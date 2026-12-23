import { Invoice, ServiceItem } from '../types';

const STORAGE_URL_KEY = 'alimotor_sheet_url';
export const DEFAULT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbyqsJT13CfBq4PzoVS0QrNGo0t5R-kb_XpFiNYw6h7gmOKzpDbP5GdHruFYUQIqKMLemg/exec';

export const getStoredSheetUrl = (): string => {
  const stored = localStorage.getItem(STORAGE_URL_KEY);
  return stored && stored.trim() !== '' ? stored.trim() : DEFAULT_SHEET_URL;
};

export const setStoredSheetUrl = (url: string): void => {
  localStorage.setItem(STORAGE_URL_KEY, url.trim());
};

export interface SyncResult {
  invoices?: Invoice[];
  services?: ServiceItem[];
  success: boolean;
  message?: string;
}

export const sanitizeInvoice = (rawInv: any): Invoice => {
  if (!rawInv) return rawInv;
  let items = Array.isArray(rawInv.items) ? rawInv.items : [];
  let status = typeof rawInv.status === 'string' ? rawInv.status : 'Belum Bayar';

  if (typeof rawInv.items === 'string' && rawInv.items.trim().startsWith('[')) {
    try { items = JSON.parse(rawInv.items); } catch { items = []; }
  }

  if (typeof status === 'string' && status.trim().startsWith('[')) {
    try {
      const parsedItems = JSON.parse(status);
      if (Array.isArray(parsedItems) && parsedItems.length > 0) {
        items = parsedItems;
      }
    } catch {}
    status = 'Lunas';
  }

  if (!status || status.trim() === '' || status.trim().startsWith('[')) {
    status = 'Belum Bayar';
  }

  return {
    ...rawInv,
    id: String(rawInv.id || ''),
    customerName: String(rawInv.customerName || ''),
    customerPhone: String(rawInv.customerPhone || ''),
    customerEmail: String(rawInv.customerEmail || ''),
    vehiclePlate: String(rawInv.vehiclePlate || ''),
    vehicleModel: String(rawInv.vehicleModel || ''),
    vehicleKM: Number(rawInv.vehicleKM || 0),
    date: String(rawInv.date || ''),
    items: items,
    notes: String(rawInv.notes || ''),
    discount: Number(rawInv.discount || 0),
    paymentMethod: String(rawInv.paymentMethod || 'Tunai'),
    status: status as any,
    createdAt: String(rawInv.createdAt || '')
  };
};

export const syncFetchAll = async (webAppUrl?: string): Promise<SyncResult> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) {
    return { success: false, message: 'URL Google Apps Script belum dikonfigurasi.' };
  }

  if (!url.includes('/exec')) {
    return { success: false, message: 'URL harus berupa Web App URL yang berakhiran /exec!' };
  }

  try {
    const fetchUrl = `${url}?action=getAll&t=${Date.now()}`;
    const response = await fetch(fetchUrl, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    const rawInvoices = Array.isArray(data.invoices) ? data.invoices : [];
    return {
      success: data.success !== false,
      invoices: rawInvoices.map(sanitizeInvoice),
      services: Array.isArray(data.services) ? data.services : [],
    };
  } catch (error: any) {
    console.error('Failed to fetch from Google Sheets:', error);
    return { 
      success: false, 
      message: 'Gagal terhubung. Pastikan saat Deploy di Apps Script, "Akses / Who has access" diatur ke "Siapa saja / Anyone".' 
    };
  }
};

export const syncSaveInvoice = async (invoice: Invoice, sendEmail: boolean = false, webAppUrl?: string): Promise<boolean> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) return false;

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'saveInvoice',
        payload: {
          invoice: invoice,
          sendEmail: sendEmail
        },
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    return result.success === true;
  } catch (error) {
    console.error('Failed to save invoice to Google Sheets:', error);
    return false;
  }
};

export const syncUploadPdf = async (invoiceId: string, pdfBase64: string, webAppUrl?: string): Promise<{ success: boolean; url?: string; message?: string }> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) return { success: false, message: 'URL belum dikonfigurasi' };

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'uploadPdf',
        payload: {
          invoiceId: invoiceId,
          pdfData: pdfBase64
        },
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    if (result.success && result.url) {
      return { success: true, url: result.url };
    }
    return { success: false, message: result.message || 'Gagal mengupload PDF ke Drive.' };
  } catch (error: any) {
    console.error('Failed to upload PDF:', error);
    return { success: false, message: error.message || 'Terjadi kesalahan jaringan.' };
  }
};

export const syncSendEmail = async (invoice: Invoice, webAppUrl?: string): Promise<{ success: boolean; message: string }> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) {
    return { success: false, message: 'URL Google Apps Script belum dikonfigurasi. Hubungkan cloud di menu Pengaturan.' };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'sendEmail',
        payload: {
          invoice: invoice
        },
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    if (result.success === true) {
      return { success: true, message: 'Invoice berhasil dikirim ke email pelanggan!' };
    } else {
      return { success: false, message: result.message || 'Gagal mengirim email.' };
    }
  } catch (error: any) {
    console.error('Failed to send email:', error);
    return { success: false, message: error.message || 'Terjadi kesalahan saat mengirim email.' };
  }
};

export const syncDeleteInvoice = async (id: string, webAppUrl?: string): Promise<boolean> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) return false;

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'deleteInvoice',
        payload: { id },
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    return result.success === true;
  } catch (error) {
    console.error('Failed to delete invoice from Google Sheets:', error);
    return false;
  }
};

export const syncSaveService = async (service: ServiceItem, webAppUrl?: string): Promise<boolean> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) return false;

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'saveService',
        payload: service,
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    return result.success === true;
  } catch (error) {
    console.error('Failed to save service to Google Sheets:', error);
    return false;
  }
};

export const syncDeleteService = async (id: string, webAppUrl?: string): Promise<boolean> => {
  const url = webAppUrl || getStoredSheetUrl();
  if (!url) return false;

  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'deleteService',
        payload: { id },
      }),
    });
    const resText = await response.text();
    const result = JSON.parse(resText);
    return result.success === true;
  } catch (error) {
    console.error('Failed to delete service from Google Sheets:', error);
    return false;
  }
};

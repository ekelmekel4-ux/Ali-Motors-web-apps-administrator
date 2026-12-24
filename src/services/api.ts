import { Invoice, ServiceItem } from '../types';
import { API_URL, getAccessToken } from './auth';

const STORAGE_URL_KEY = 'alimotor_sheet_url';
export const DEFAULT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbyqsJT13CfBq4PzoVS0QrNGo0t5R-kb_XpFiNYw6h7gmOKzpDbP5GdHruFYUQIqKMLemg/exec';

/** URL Apps Script lama. Masih dipakai untuk kirim email & upload PDF invoice. */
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

export interface MeResult {
  userId: string;
  email: string;
  role: 'administrator' | 'view-only';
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

// ── Client API Neon ──

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API error ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

export const apiGetMe = async (): Promise<MeResult> => request<MeResult>('/api/me');

export const syncFetchAll = async (_webAppUrl?: string): Promise<SyncResult> => {
  try {
    const [invoices, services] = await Promise.all([
      request<any[]>('/api/invoices'),
      request<ServiceItem[]>('/api/services'),
    ]);
    return {
      success: true,
      invoices: invoices.map(sanitizeInvoice),
      services,
    };
  } catch (error: any) {
    console.error('Failed to fetch from Neon:', error);
    return { success: false, message: error?.message || 'Gagal terhubung ke database Neon.' };
  }
};

export const syncSaveInvoice = async (invoice: Invoice, sendEmail: boolean = false, _webAppUrl?: string): Promise<boolean> => {
  try {
    await request(`/api/invoices/${encodeURIComponent(invoice.id)}`, {
      method: 'PUT',
      body: JSON.stringify(invoice),
    });
    if (sendEmail && invoice.customerEmail && invoice.customerEmail.trim() !== '') {
      await syncSendEmail(invoice);
    }
    return true;
  } catch (error) {
    console.error('Failed to save invoice to Neon:', error);
    return false;
  }
};

export const syncDeleteInvoice = async (id: string, _webAppUrl?: string): Promise<boolean> => {
  try {
    await request(`/api/invoices/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return true;
  } catch (error) {
    console.error('Failed to delete invoice from Neon:', error);
    return false;
  }
};

export const syncSaveService = async (service: ServiceItem, _webAppUrl?: string): Promise<boolean> => {
  try {
    await request(`/api/services/${encodeURIComponent(service.id)}`, {
      method: 'PUT',
      body: JSON.stringify(service),
    });
    return true;
  } catch (error) {
    console.error('Failed to save service to Neon:', error);
    return false;
  }
};

export const syncDeleteService = async (id: string, _webAppUrl?: string): Promise<boolean> => {
  try {
    await request(`/api/services/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return true;
  } catch (error) {
    console.error('Failed to delete service from Neon:', error);
    return false;
  }
};

// ── Fungsi lama (Apps Script): email & upload PDF ──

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

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Invoice } from '../types';
import { syncUploadPdf } from '../services/api';

function formatRp(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  if (dateStr.includes('T')) {
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }
  return dateStr;
}

/**
 * Generates the invoice PDF, uploads it via Google Apps Script to Google Drive,
 * and opens WhatsApp with a message containing the Google Drive link.
 *
 * Layout: A5 portrait with large, high-contrast typography so it stays
 * readable for elderly customers when printed or viewed on a phone.
 * 
 * @param invoice The invoice to generate and share.
 * @param onStatusChange Callback to update status/loading state in the UI.
 */
export async function generateAndShareInvoicePdf(
  invoice: Invoice,
  onStatusChange?: (status: 'generating' | 'uploading' | 'done' | 'error', message?: string) => void
): Promise<void> {
  if (onStatusChange) onStatusChange('generating', 'Menyusun berkas PDF invoice...');

  try {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 10;
    const contentW = pageW - margin * 2;

    // ── Header Section ──
    doc.setFillColor(220, 38, 38); // red-600
    doc.rect(0, 0, pageW, 4, 'F');

    // Title Logo
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('ALI MOTOR', margin, 16);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text('BENGKEL MESIN BENSIN DAN DIESEL', margin, 21.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('LAS KETOK, CAT DUKO, TUNE UP', margin, 26);

    // Invoice ID & Status Info (Top Right)
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE ID', pageW - margin, 11, { align: 'right' });
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(220, 38, 38);
    doc.text(invoice.id || '-', pageW - margin, 17, { align: 'right' });

    // Status Badge below ID
    const statusColors: Record<string, { bg: [number, number, number], txt: [number, number, number] }> = {
      'Lunas': { bg: [220, 252, 231], txt: [21, 128, 61] },
      'Belum Bayar': { bg: [254, 243, 199], txt: [180, 83, 9] },
      'Terlambat': { bg: [254, 226, 226], txt: [185, 28, 28] },
    };
    const sc = statusColors[invoice.status] || { bg: [241, 245, 249], txt: [71, 85, 105] };
    doc.setFillColor(sc.bg[0], sc.bg[1], sc.bg[2]);
    doc.roundedRect(pageW - margin - 28, 20.5, 28, 7, 1.5, 1.5, 'F');
    doc.setTextColor(sc.txt[0], sc.txt[1], sc.txt[2]);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text(invoice.status || '', pageW - margin - 14, 25, { align: 'center' });

    // Thin separator
    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.5);
    doc.line(margin, 31, pageW - margin, 31);

    // ── Date and payment method metadata ──
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('TANGGAL', margin, 37);
    doc.text('PEMBAYARAN', margin + 48, 37);
    doc.text('DIBUAT', margin + 96, 37);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(formatDate(invoice.date), margin, 43);
    doc.text(invoice.paymentMethod || 'Tunai', margin + 48, 43);

    let timeStr = '-';
    if (invoice.createdAt && !isNaN(new Date(invoice.createdAt).getTime())) {
      timeStr = new Date(invoice.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    }
    doc.text(timeStr, margin + 96, 43);

    // Thin separator
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, 47, pageW - margin, 47);

    // ── Customer Info Card (full width, large text) ──
    let cardY = 51;
    const cardH = 33;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, cardY, contentW, cardH, 2, 2, 'FD');

    doc.setTextColor(220, 38, 38);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text('DATA PELANGGAN', margin + 5, cardY + 7);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Nama:', margin + 5, cardY + 14.5);
    doc.text('Telp/WA:', margin + 5, cardY + 21.5);
    doc.text('Email:', margin + 5, cardY + 28.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(invoice.customerName || '-', margin + 30, cardY + 14.5);
    doc.text(invoice.customerPhone || '-', margin + 30, cardY + 21.5);
    doc.text(invoice.customerEmail || '-', margin + 30, cardY + 28.5);

    // ── Vehicle Info Card (full width, large text) ──
    cardY += cardH + 4;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, cardY, contentW, cardH, 2, 2, 'FD');

    doc.setTextColor(220, 38, 38);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text('DETAIL KENDARAAN', margin + 5, cardY + 7);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Plat:', margin + 5, cardY + 14.5);
    doc.text('Motor:', margin + 5, cardY + 21.5);
    doc.text('Odometer:', margin + 5, cardY + 28.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(invoice.vehiclePlate || '-', margin + 30, cardY + 14.5);
    doc.text(invoice.vehicleModel || '-', margin + 30, cardY + 21.5);
    doc.text(`${(invoice.vehicleKM || 0).toLocaleString('id-ID')} KM`, margin + 30, cardY + 28.5);

    // Notes Section
    let currentY = cardY + cardH + 5;
    if (invoice.notes && invoice.notes.trim()) {
      doc.setFillColor(254, 252, 251);
      doc.setDrawColor(254, 226, 226);
      doc.roundedRect(margin, currentY, contentW, 12, 1.5, 1.5, 'FD');
      doc.setTextColor(220, 38, 38);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Catatan:', margin + 4, currentY + 7.5);
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(invoice.notes, margin + 20, currentY + 7.5);
      currentY += 15;
    }

    // ── Items Table ──
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const subtotal = items.reduce((s, item) => s + (item.quantity || 1) * (item.unitPrice || 0), 0);
    const discount = invoice.discount || 0;
    const total = Math.max(0, subtotal - discount);

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['Jenis', 'Deskripsi', 'Qty', 'Harga', 'Total']],
      body: items.map((item) => [
        (item.type || 'Jasa').toUpperCase(),
        item.description || '-',
        item.quantity || 1,
        formatRp(item.unitPrice || 0),
        formatRp((item.quantity || 1) * (item.unitPrice || 0)),
      ]),
      headStyles: {
        fillColor: [220, 38, 38],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9.5,
        cellPadding: 2,
      },
      bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59], cellPadding: 2 },
      alternateRowStyles: { fillColor: [255, 255, 255] },
      columnStyles: {
        0: { cellWidth: 18, halign: 'left', fontStyle: 'bold' },
        2: { cellWidth: 10, halign: 'center' },
        3: { cellWidth: 30, halign: 'right' },
        4: { cellWidth: 30, halign: 'right', fontStyle: 'bold' },
      },
      didDrawCell: (data) => {
        if (data.column.index === 0 && data.cell.section === 'body') {
          const text = data.cell.text[0];
          if (text === 'SPARE PART') {
            doc.setTextColor(180, 83, 9);
          } else {
            doc.setTextColor(220, 38, 38);
          }
        }
      }
    });

    const afterTable = (doc as any).lastAutoTable.finalY + 7;

    // ── Summary Calculation Box ──
    const totalsX = pageW - margin - 55;
    const valX = pageW - margin;

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.text('Subtotal:', totalsX, afterTable);
    doc.setTextColor(30, 41, 59);
    doc.text(formatRp(subtotal), valX, afterTable, { align: 'right' });

    let totalY = afterTable + 7;
    if (discount > 0) {
      doc.setTextColor(100, 116, 139);
      doc.text('Diskon:', totalsX, totalY);
      doc.setTextColor(22, 163, 74);
      doc.text(`- ${formatRp(discount)}`, valX, totalY, { align: 'right' });
      totalY += 7;
    }

    doc.setDrawColor(220, 38, 38);
    doc.setLineWidth(0.3);
    doc.line(totalsX, totalY - 2, valX, totalY - 2);

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(220, 38, 38);
    doc.text('TOTAL:', totalsX, totalY + 4);
    doc.text(formatRp(total), valX, totalY + 4, { align: 'right' });

    // ── Footer ──
    const footerY = pageH - 16;
    if (totalY + 10 < footerY - 2) {
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.5);
      doc.line(margin, footerY - 2, pageW - margin, footerY - 2);

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text('Terima kasih telah mempercayakan kendaraan Anda di ALI MOTOR!', pageW / 2, footerY + 3, { align: 'center' });
      doc.text('Invoice ini sah dan diproses secara komputerisasi.', pageW / 2, footerY + 7.5, { align: 'center' });
    }

    // ── Pre-open blank tab to bypass Browser Popup Blocker ──
    const waWindow = window.open('about:blank', '_blank');

    // Output Base64 string of the PDF
    const pdfBase64 = doc.output('datauristring');

    // ── Uploading to Google Drive ──
    if (onStatusChange) onStatusChange('uploading', 'Mengunggah file PDF ke Google Drive...');
    
    let driveLink = '';
    try {
      const uploadRes = await syncUploadPdf(invoice.id, pdfBase64);
      if (uploadRes.success && uploadRes.url) {
        driveLink = uploadRes.url;
      } else {
        console.warn('Apps Script upload failed:', uploadRes.message);
      }
    } catch (err) {
      console.error('Failed to upload PDF during sharing:', err);
    }

    if (onStatusChange) onStatusChange('done');

    // ── Open WhatsApp ──
    const waPhone = invoice.customerPhone ? String(invoice.customerPhone).replace(/[^0-9]/g, '') : '';
    let cleanPhone = waPhone;
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.substring(1);
    } else if (cleanPhone.startsWith('8')) {
      cleanPhone = '62' + cleanPhone;
    }

    const linkSection = driveLink 
      ? `📄 *Link PDF Invoice:* ${driveLink}\n` 
      : `*(Silakan lampirkan file PDF yang baru terunduh dari perangkat Anda)*\n`;

    const message =
      `*ALI MOTOR* — Servis & Spare Part Motor\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `Halo *${invoice.customerName || 'Pelanggan'}*,\n` +
      `Berikut rincian tagihan servis motor Anda:\n\n` +
      `📄 *No. Invoice:* ${invoice.id || '-'}\n` +
      `Motor: ${invoice.vehicleModel || '-'} (${invoice.vehiclePlate || '-'})\n` +
      `Total Tagihan: *${formatRp(total)}*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n\n` +
      linkSection +
      `Terima kasih telah mempercayakan kendaraan Anda di *Ali Motor*! 🙏`;

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    // Redirect the pre-opened blank window to WhatsApp
    if (waWindow) {
      waWindow.location.href = waUrl;
    }
  } catch (error: any) {
    console.error('Error generating/sharing PDF:', error);
    if (onStatusChange) onStatusChange('error', error.message || 'Gagal memproses sharing PDF.');
  }
}

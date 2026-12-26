/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Invoice } from '../types';

export function formatInvoiceRp(value: number): string {
  return 'Rp ' + Math.round(Number(value) || 0).toLocaleString('id-ID');
}

export interface InvoiceTotals {
  totalJasa: number;
  totalSparePart: number;
  subtotal: number;
  discount: number;
  totalAkhir: number;
}

export function calculateInvoiceTotals(invoice: Invoice): InvoiceTotals {
  const items = Array.isArray(invoice?.items) ? invoice.items : [];
  let totalJasa = 0;
  let totalSparePart = 0;

  items.forEach((item) => {
    const lineTotal = (item.quantity || 1) * (item.unitPrice || 0);
    if (item.type === 'Spare Part') {
      totalSparePart += lineTotal;
    } else {
      totalJasa += lineTotal;
    }
  });

  const subtotal = totalJasa + totalSparePart;
  const discount = Number(invoice?.discount || 0);
  const totalAkhir = Math.max(0, subtotal - discount);

  return { totalJasa, totalSparePart, subtotal, discount, totalAkhir };
}

/** Normalisasi nomor telepon Indonesia ke format internasional (62...) untuk WhatsApp. */
export function cleanWaPhone(phone?: string): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

/** Template pesan WhatsApp untuk invoice. */
export function buildInvoiceWaMessage(invoice: Invoice): string {
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const { totalAkhir } = calculateInvoiceTotals(invoice);

  const itemsText = items
    .map((item, idx) => {
      const qty = item.quantity || 1;
      const lineTotal = qty * (item.unitPrice || 0);
      return `${idx + 1}. ${item.description || 'Jasa'} (${qty}x) - Rp ${lineTotal.toLocaleString('id-ID')}`;
    })
    .join('\n');

  return (
    `*ALI MOTOR*\n` +
    `Layanan Servis & Suku Cadang Motor Bergaransi\n` +
    `------------------------------------------\n` +
    `Halo *${invoice.customerName || 'Pelanggan'}*,\n` +
    `Berikut rincian tagihan invoice servis motor Anda:\n\n` +
    `📄 *No. Invoice:* ${invoice.id || '-'}\n` +
    `🏍️ *Motor:* ${invoice.vehicleModel || '-'} (${invoice.vehiclePlate || '-'})\n` +
    `📅 *Tanggal:* ${invoice.date || '-'}\n` +
    `📌 *Status:* ${invoice.status || '-'}\n\n` +
    `*Rincian Pekerjaan & Part:*\n${itemsText || '-'}\n\n` +
    `💰 *Total Tagihan:* *Rp ${totalAkhir.toLocaleString('id-ID')}*\n` +
    `------------------------------------------\n` +
    `Terima kasih telah mempercayakan kendaraan Anda di *ALI MOTOR*! 🙏`
  );
}

/** URL wa.me dengan template pesan invoice. */
export function buildInvoiceWaUrl(invoice: Invoice, message?: string): string {
  const text = message ?? buildInvoiceWaMessage(invoice);
  const phone = cleanWaPhone(invoice.customerPhone);
  return phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** URL wa.me untuk chat umum (tanpa template invoice). */
export function buildWaChatUrl(phone: string | undefined, message: string): string {
  const clean = cleanWaPhone(phone);
  return clean
    ? `https://wa.me/${clean}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

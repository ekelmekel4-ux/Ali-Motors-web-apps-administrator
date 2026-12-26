/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Render invoice menjadi gambar PNG (canvas) siap dibagikan / diunduh.
 */

import { Invoice } from '../types';
import { calculateInvoiceTotals, formatInvoiceRp } from './invoiceMessage';
import logoEmblem from '../assets/logo_emblem.png';
import logoText from '../assets/logo_text.png';

const FONT = "Poppins, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['-'];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  let value = String(text ?? '');
  if (ctx.measureText(value).width <= maxWidth) return value;
  while (value.length > 1 && ctx.measureText(value + '…').width > maxWidth) {
    value = value.slice(0, -1);
  }
  return value + '…';
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const ratio = Math.min(w / iw, h / ih);
  const dw = iw * ratio;
  const dh = ih * ratio;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  centerY: number,
  text: string,
  opts: {
    bg: string;
    fg: string;
    font: string;
    padX?: number;
    height?: number;
    align?: 'left' | 'center' | 'right';
    radius?: number;
  }
): number {
  const { bg, fg, font, padX = 10, height = 22, align = 'left', radius = 11 } = opts;
  ctx.save();
  ctx.font = font;
  const textW = ctx.measureText(text).width;
  const w = textW + padX * 2;
  let px = x;
  if (align === 'right') px = x - w;
  else if (align === 'center') px = x - w / 2;
  const py = centerY - height / 2;
  roundRect(ctx, px, py, w, height, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + w / 2, centerY + 0.5);
  ctx.restore();
  return w;
}

function drawInfoCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  rows: [string, string][]
) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 10px ${FONT}`;
  ctx.fillStyle = '#dc2626';
  ctx.fillText(title, x + 16, y + 25);

  const labelX = x + 16;
  const valueX = x + 88;
  const valueMaxW = w - 88 - 16;
  rows.forEach(([label, value], idx) => {
    const rowY = y + 49 + idx * 19;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(label, labelX, rowY);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(fitText(ctx, value || '-', valueMaxW), valueX, rowY);
  });
}

function formatInvoiceDate(dateStr?: string): string {
  const raw = String(dateStr || '').trim();
  if (!raw) return '-';
  if (raw.includes('T')) {
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
  return raw;
}

function formatCreatedTime(createdAt?: string): string {
  if (!createdAt) return '-';
  const d = new Date(createdAt);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':') + ' WIB';
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

async function waitForFonts() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.allSettled([
      document.fonts.load('500 12px Poppins'),
      document.fonts.load('600 12px Poppins'),
      document.fonts.load('700 12px Poppins'),
      document.fonts.load('800 12px Poppins'),
    ]);
    await document.fonts.ready;
  } catch {
    // abaikan, pakai fallback font
  }
}

async function drawInvoiceToCanvas(invoice: Invoice): Promise<HTMLCanvasElement> {
  await waitForFonts();
  const [emblemImg, wordmarkImg] = await Promise.all([loadImage(logoEmblem), loadImage(logoText)]);

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const totals = calculateInvoiceTotals(invoice);

  const W = 760;
  const SCALE = 2;
  const P = 40;
  const CW = W - P * 2;
  const maxLogicalHeight = 1500 + items.length * 80;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = maxLogicalHeight * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung browser ini.');
  ctx.scale(SCALE, SCALE);

  // Latar putih penuh
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, maxLogicalHeight);

  // Aksen atas
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, '#dc2626');
  barGrad.addColorStop(1, '#9f1239');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, W, 10);

  // ── Header ──
  let brandX = P;
  if (emblemImg) {
    drawImageContain(ctx, emblemImg, P, 28, 72, 72);
    brandX = P + 82;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (wordmarkImg) {
    const iw = wordmarkImg.naturalWidth || wordmarkImg.width;
    const ih = wordmarkImg.naturalHeight || wordmarkImg.height;
    const wordmarkH = 30;
    const wordmarkW = Math.min(270, iw && ih ? (iw / ih) * wordmarkH : 240);
    ctx.drawImage(wordmarkImg, brandX, 32, wordmarkW, wordmarkH);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText('ALI MOTOR', brandX, 60);
  }
  ctx.fillStyle = '#334155';
  ctx.font = `700 9.5px ${FONT}`;
  ctx.fillText('BENGKEL MESIN BENSIN DAN DIESEL', brandX, 79);
  ctx.fillStyle = '#64748b';
  ctx.font = `600 9px ${FONT}`;
  ctx.fillText('LAS KETOK, CAT DUKO, TUNE UP', brandX, 93);

  const rightX = W - P;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = `700 9.5px ${FONT}`;
  ctx.fillText('INVOICE ID', rightX, 44);
  ctx.fillStyle = '#dc2626';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(invoice.id || '-', rightX, 68);

  const status = invoice.status || 'Belum Bayar';
  const statusPalette: Record<string, { bg: string; fg: string }> = {
    Lunas: { bg: '#dcfce7', fg: '#15803d' },
    'Belum Bayar': { bg: '#fef3c7', fg: '#b45309' },
    Terlambat: { bg: '#fee2e2', fg: '#b91c1c' },
  };
  const sc = statusPalette[status] || { bg: '#f1f5f9', fg: '#475569' };
  drawPill(ctx, rightX, 90, status.toUpperCase(), {
    bg: sc.bg,
    fg: sc.fg,
    font: `700 10.5px ${FONT}`,
    padX: 12,
    height: 22,
    align: 'right',
    radius: 11,
  });

  // Garis pemisah header
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(P, 112);
  ctx.lineTo(P + CW, 112);
  ctx.stroke();

  // ── Metadata ──
  const metaY = 128;
  const metaCols = [
    { x: P, label: 'TANGGAL', value: formatInvoiceDate(invoice.date) },
    { x: P + 230, label: 'PEMBAYARAN', value: invoice.paymentMethod || 'Tunai' },
    { x: P + 460, label: 'DIBUAT', value: formatCreatedTime(invoice.createdAt) },
  ];
  ctx.textAlign = 'left';
  metaCols.forEach((col) => {
    ctx.font = `700 9px ${FONT}`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(col.label, col.x, metaY);
    ctx.font = `600 13.5px ${FONT}`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(col.value, col.x, metaY + 20);
  });

  ctx.beginPath();
  ctx.moveTo(P, 164);
  ctx.lineTo(P + CW, 164);
  ctx.stroke();

  // ── Kartu pelanggan & kendaraan ──
  const cardY = 180;
  const cardGap = 14;
  const cardW = (CW - cardGap) / 2;
  const cardH = 108;

  drawInfoCard(ctx, P, cardY, cardW, cardH, 'DATA PELANGGAN', [
    ['Nama', invoice.customerName || '-'],
    ['Telp/WA', invoice.customerPhone || '-'],
    ['Email', invoice.customerEmail || '-'],
  ]);
  drawInfoCard(ctx, P + cardW + cardGap, cardY, cardW, cardH, 'DETAIL KENDARAAN', [
    ['Plat', (invoice.vehiclePlate || '-').toUpperCase()],
    ['Motor', invoice.vehicleModel || '-'],
    ['Odometer', `${(Number(invoice.vehicleKM) || 0).toLocaleString('id-ID')} KM`],
  ]);

  // ── Catatan ──
  let y = cardY + cardH + 18;
  const notes = (invoice.notes || '').trim();
  if (notes) {
    ctx.font = `500 12px ${FONT}`;
    const noteLines = wrapText(ctx, notes, CW - 100);
    const boxH = Math.max(38, 20 + noteLines.length * 17);
    roundRect(ctx, P, y, CW, boxH, 10);
    ctx.fillStyle = '#fffbeb';
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillStyle = '#dc2626';
    ctx.fillText('Catatan:', P + 14, y + 23);
    ctx.font = `500 12px ${FONT}`;
    ctx.fillStyle = '#475569';
    noteLines.forEach((line, idx) => {
      ctx.fillText(line, P + 84, y + 23 + idx * 17);
    });
    y += boxH + 16;
  }

  // ── Tabel rincian ──
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 11px ${FONT}`;
  ctx.fillText('RINCIAN PEKERJAAN & SUKU CADANG', P, y + 8);
  const tableY = y + 20;

  const COL = {
    jenisX: P + 12,
    descX: P + 96,
    descW: 248,
    qtyX: P + 392,
    hargaX: P + 538,
    totalX: P + CW - 12,
  };
  const headerH = 34;
  roundRect(ctx, P, tableY, CW, headerH, 8);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 10px ${FONT}`;
  ctx.textBaseline = 'middle';
  const headerMidY = tableY + headerH / 2 + 0.5;
  ctx.textAlign = 'left';
  ctx.fillText('JENIS', COL.jenisX, headerMidY);
  ctx.fillText('DESKRIPSI', COL.descX, headerMidY);
  ctx.textAlign = 'center';
  ctx.fillText('QTY', COL.qtyX, headerMidY);
  ctx.textAlign = 'right';
  ctx.fillText('HARGA', COL.hargaX, headerMidY);
  ctx.fillText('TOTAL', COL.totalX, headerMidY);
  ctx.textBaseline = 'alphabetic';

  let rowY = tableY + headerH;

  if (items.length === 0) {
    const rowH = 52;
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Belum ada rincian jasa atau suku cadang.', P + CW / 2, rowY + rowH / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    rowY += rowH;
  } else {
    items.forEach((item, index) => {
      const qty = item.quantity || 1;
      const unitPrice = item.unitPrice || 0;
      const lineTotal = qty * unitPrice;
      const isPart = item.type === 'Spare Part';
      const typeLabel = isPart ? 'SPARE PART' : 'JASA';

      ctx.font = `500 12px ${FONT}`;
      const descLines = wrapText(ctx, item.description || 'Layanan Servis', COL.descW);
      const rowH = Math.max(46, descLines.length * 17 + 20);

      if (index % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(P, rowY, CW, rowH);
      }

      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(P, rowY + rowH - 0.5);
      ctx.lineTo(P + CW, rowY + rowH - 0.5);
      ctx.stroke();

      const midY = rowY + rowH / 2;

      drawPill(ctx, COL.jenisX, midY, typeLabel, {
        bg: isPart ? '#fef3c7' : '#fee2e2',
        fg: isPart ? '#92400e' : '#b91c1c',
        font: `800 8.5px ${FONT}`,
        padX: 8,
        height: 21,
        radius: 6,
        align: 'left',
      });

      ctx.fillStyle = '#1e293b';
      ctx.font = `500 12px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const firstLineY = midY - ((descLines.length - 1) * 17) / 2 + 0.5;
      descLines.forEach((line, li) => {
        ctx.fillText(line, COL.descX, firstLineY + li * 17);
      });

      ctx.fillStyle = '#334155';
      ctx.font = `600 12.5px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(qty), COL.qtyX, midY + 0.5);

      ctx.font = `500 12.5px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(formatInvoiceRp(unitPrice), COL.hargaX, midY + 0.5);

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(formatInvoiceRp(lineTotal), COL.totalX, midY + 0.5);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      rowY += rowH;
    });
  }

  // ── Ringkasan total ──
  const boxW = 310;
  const boxX = P + CW - boxW;
  const boxY = rowY + 18;
  const innerLeft = boxX + 16;
  const innerRight = boxX + boxW - 16;

  const hasDiscount = totals.discount > 0;
  const subtotalBaseline = boxY + 84;
  const discountBaseline = subtotalBaseline + 22;
  const divider2Y = (hasDiscount ? discountBaseline : subtotalBaseline) + 12;
  const totalLineY = divider2Y + 29;
  const boxH = totalLineY - boxY + 16;

  roundRect(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.stroke();

  const drawSummaryRow = (
    label: string,
    value: string,
    baseline: number,
    opts?: { labelFont?: string; valueFont?: string; labelColor?: string; valueColor?: string }
  ) => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = opts?.labelFont || `500 12px ${FONT}`;
    ctx.fillStyle = opts?.labelColor || '#475569';
    ctx.fillText(label, innerLeft, baseline);
    ctx.textAlign = 'right';
    ctx.font = opts?.valueFont || `600 12.5px ${FONT}`;
    ctx.fillStyle = opts?.valueColor || '#0f172a';
    ctx.fillText(value, innerRight, baseline);
  };

  drawSummaryRow('Total Jasa Servis', formatInvoiceRp(totals.totalJasa), boxY + 30);
  drawSummaryRow('Total Spare Part', formatInvoiceRp(totals.totalSparePart), boxY + 52);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerLeft, boxY + 64);
  ctx.lineTo(innerRight, boxY + 64);
  ctx.stroke();

  drawSummaryRow('Subtotal Keseluruhan', formatInvoiceRp(totals.subtotal), subtotalBaseline);

  if (hasDiscount) {
    drawSummaryRow('Diskon', `-${formatInvoiceRp(totals.discount)}`, discountBaseline, {
      labelColor: '#e11d48',
      valueColor: '#e11d48',
      valueFont: `700 12.5px ${FONT}`,
    });
  }

  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(innerLeft, divider2Y);
  ctx.lineTo(innerRight, divider2Y);
  ctx.stroke();

  drawSummaryRow('TOTAL AKHIR', formatInvoiceRp(totals.totalAkhir), totalLineY, {
    labelFont: `800 12px ${FONT}`,
    valueFont: `800 18px ${FONT}`,
    labelColor: '#dc2626',
    valueColor: '#dc2626',
  });
  ctx.textAlign = 'left';

  // ── Footer ──
  const footerTop = boxY + boxH + 26;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(P, footerTop);
  ctx.lineTo(P + CW, footerTop);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#0f172a';
  ctx.fillText('Terima Kasih Atas Kepercayaan Anda Kepada ALI MOTOR', W / 2, footerTop + 26);
  ctx.font = `500 10.5px ${FONT}`;
  ctx.fillStyle = '#475569';
  ctx.fillText(
    'Jl. Jombang Raya No. 1 Kel. Pondok Pucung Kec. Pondok Aren, Tangerang Selatan - Banten 15229',
    W / 2,
    footerTop + 44
  );
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#dc2626';
  ctx.fillText('WA. 0877-6037-8787', W / 2, footerTop + 62);

  const finalHeight = Math.ceil(footerTop + 62 + 24);

  // Potong canvas sesuai tinggi konten sebenarnya
  const out = document.createElement('canvas');
  out.width = W * SCALE;
  out.height = finalHeight * SCALE;
  const outCtx = out.getContext('2d');
  if (!outCtx) throw new Error('Canvas tidak didukung browser ini.');
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(canvas, 0, 0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** Membuat Blob PNG dari invoice. */
export async function generateInvoiceImageBlob(invoice: Invoice): Promise<Blob> {
  const canvas = await drawInvoiceToCanvas(invoice);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal menghasilkan gambar invoice.'));
    }, 'image/png');
  });
}

export function sanitizeInvoiceFileName(id: string): string {
  const safe = String(id || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return safe || 'ALI-MOTOR';
}

/** Membuat File PNG siap dibagikan / diunduh. */
export async function generateInvoiceImageFile(invoice: Invoice): Promise<File> {
  const blob = await generateInvoiceImageBlob(invoice);
  return new File([blob], `Invoice-${sanitizeInvoiceFileName(invoice.id)}.png`, { type: 'image/png' });
}

/** Memicu unduhan file di browser. */
export function triggerFileDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** Menyalin gambar ke clipboard (jika didukung browser). */
export async function copyImageBlobToClipboard(blob: Blob): Promise<boolean> {
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.write !== 'function') {
      return false;
    }
    const pngBlob = blob.type === 'image/png' ? blob : new Blob([blob], { type: 'image/png' });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ChevronLeft,
  Printer,
  Calendar,
  User,
  Car,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  Pencil,
  Image as ImageIcon
} from 'lucide-react';
import { Invoice, InvoiceStatus } from '../types';
import { formatRupiah } from './Dashboard';
import { syncSendEmail } from '../services/api';
import { generateAndShareInvoicePdf } from '../utils/generateInvoicePdf';
import InvoiceImageShareModal from './InvoiceImageShareModal';

import logoEmblem from '../assets/logo_emblem.png';
import logoText from '../assets/logo_text.png';

interface InvoiceDetailProps {
  invoice: Invoice;
  onBack: () => void;
  onEdit: () => void;
  userRole?: 'administrator' | 'view-only';
  backLabel?: string;
}

export default function InvoiceDetail({ invoice, onBack, onEdit, userRole, backLabel = 'Kembali ke List' }: InvoiceDetailProps) {
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [shareStatus, setShareStatus] = useState<'generating' | 'uploading' | 'done' | 'error' | null>(null);
  const [shareMessage, setShareMessage] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);

  if (!invoice) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto my-12">
        <p className="font-bold text-slate-700 text-base mb-2">Data Invoice Tidak Ditemukan</p>
        <p className="text-xs text-slate-400 mb-4">Silakan kembali ke daftar transaksi untuk memilih invoice yang valid.</p>
        <button 
          onClick={onBack}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          Kembali ke List Transaksi
        </button>
      </div>
    );
  }

  const getStatusBadge = (status?: InvoiceStatus) => {
    switch (status) {
      case 'Lunas':
        return (
          <span className="bg-green-100 text-green-800 text-xs font-bold uppercase rounded-full tracking-wider px-3 py-1 flex items-center gap-1.5 w-fit">
            <CheckCircle2 size={14} />
            Lunas
          </span>
        );
      case 'Belum Bayar':
        return (
          <span className="bg-amber-100 text-amber-800 text-xs font-bold uppercase rounded-full tracking-wider px-3 py-1 flex items-center gap-1.5 w-fit">
            <Clock size={14} />
            Belum Bayar
          </span>
        );
      case 'Terlambat':
        return (
          <span className="bg-rose-100 text-rose-800 text-xs font-bold uppercase rounded-full tracking-wider px-3 py-1 flex items-center gap-1.5 w-fit">
            <AlertTriangle size={14} />
            Terlambat
          </span>
        );
      default:
        return (
          <span className="bg-slate-100 text-slate-800 text-xs font-bold uppercase rounded-full tracking-wider px-3 py-1 flex items-center gap-1.5 w-fit">
            <Clock size={14} />
            {status || 'Belum Bayar'}
          </span>
        );
    }
  };

  const items = invoice && Array.isArray(invoice.items) ? invoice.items : [];
  const discount = invoice && typeof invoice.discount === 'number' ? invoice.discount : 0;
  const totalJasa = items.filter(i => (i.type || 'Jasa') === 'Jasa').reduce((sum, item) => sum + ((item.quantity || 1) * (item.unitPrice || 0)), 0);
  const totalSparePart = items.filter(i => i.type === 'Spare Part').reduce((sum, item) => sum + ((item.quantity || 1) * (item.unitPrice || 0)), 0);
  const subtotal = totalJasa + totalSparePart;
  const totalAkhir = Math.max(0, subtotal - discount);

  const handlePrintPDF = () => {
    window.print();
  };

  const handleSendEmail = async () => {
    if (!invoice.customerEmail) {
      alert('Email pelanggan belum terisi pada invoice ini!');
      return;
    }

    setIsSendingEmail(true);
    setEmailFeedback(null);
    const res = await syncSendEmail(invoice);
    setIsSendingEmail(false);

    if (res.success) {
      setEmailFeedback({ type: 'success', message: res.message });
    } else {
      setEmailFeedback({ type: 'error', message: res.message });
    }
  };

  const canEdit = userRole !== 'view-only';
  const isSharingPdf = shareStatus === 'generating' || shareStatus === 'uploading';
  const mobileIconBtn =
    'h-14 px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold leading-none whitespace-nowrap transition-all shadow-sm cursor-pointer disabled:opacity-50 bg-[#ffffff] text-[#475569] border border-[#e2e8f0] hover:bg-[#f8fafc]';

  const handleSharePdf = async () => {
    await generateAndShareInvoicePdf(invoice, (status, msg) => {
      setShareStatus(status);
      if (msg) setShareMessage(msg);
      if (status === 'done' || status === 'error') {
        setTimeout(() => setShareStatus(null), 3000);
      }
    });
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto pb-8 print:pb-0">
      {/* Back button and Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-3 print:hidden">
        <button 
          onClick={onBack}
          className="flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap self-start"
        >
          <ChevronLeft size={16} />
          {backLabel}
        </button>

        {/* Mobile actions */}
        <div className="md:hidden flex flex-col gap-2 w-full">
          {canEdit ? (
            <button
              onClick={onEdit}
              className="h-11 w-full px-4 bg-red-600 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-red-700 active:scale-[0.99] shadow-sm shadow-red-600/20 transition-all cursor-pointer whitespace-nowrap"
            >
              <Pencil size={16} className="shrink-0" />
              <span>Edit Invoice</span>
            </button>
          ) : (
            <button
              onClick={() => setShowImageModal(true)}
              className="h-11 w-full px-4 bg-green-600 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-green-700 active:scale-[0.99] shadow-sm shadow-green-600/20 transition-all cursor-pointer whitespace-nowrap"
              title="Kirim Gambar Invoice + Template Pesan ke WhatsApp (gambar otomatis diunduh)"
            >
              <ImageIcon size={16} className="shrink-0" />
              <span>Gambar + WA</span>
            </button>
          )}

          <div className={`grid gap-2 ${canEdit ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {canEdit && (
              <button
                onClick={() => setShowImageModal(true)}
                className={mobileIconBtn}
                title="Kirim Gambar Invoice + Template Pesan ke WhatsApp (gambar otomatis diunduh)"
              >
                <ImageIcon size={16} className="text-green-600 shrink-0" />
                <span>Gambar + WA</span>
              </button>
            )}

            <button
              onClick={handleSharePdf}
              disabled={isSharingPdf}
              className={mobileIconBtn}
              title="Download PDF & Kirim ke WhatsApp"
            >
              {isSharingPdf ? (
                <RefreshCw size={16} className="animate-spin text-emerald-600 shrink-0" />
              ) : (
                <MessageSquare size={16} className="text-emerald-600 shrink-0" />
              )}
              <span>{isSharingPdf ? 'Proses...' : 'PDF + WA'}</span>
            </button>

            <button
              onClick={handleSendEmail}
              disabled={isSendingEmail}
              className={mobileIconBtn}
              title="Kirim ke Email Pelanggan"
            >
              {isSendingEmail ? (
                <RefreshCw size={16} className="animate-spin text-purple-600 shrink-0" />
              ) : (
                <Mail size={16} className="text-purple-600 shrink-0" />
              )}
              <span>{isSendingEmail ? 'Mengirim...' : 'Email'}</span>
            </button>

            <button
              onClick={handlePrintPDF}
              className={mobileIconBtn}
              title="Cetak / Simpan PDF Invoice (1 Halaman A5)"
            >
              <Printer size={16} className="text-red-600 shrink-0" />
              <span>Cetak PDF</span>
            </button>
          </div>
        </div>

        {/* Desktop actions */}
        <div className="hidden md:flex md:flex-wrap md:items-center gap-2 md:flex-1 md:justify-end">
          <button
            onClick={() => setShowImageModal(true)}
            className="h-9 px-3.5 bg-green-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-green-700 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            title="Kirim Gambar Invoice + Template Pesan ke WhatsApp (gambar otomatis diunduh)"
          >
            <ImageIcon size={14} />
            <span>Gambar + WA</span>
          </button>

          <button
            onClick={handleSharePdf}
            disabled={isSharingPdf}
            className="h-9 px-3.5 bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            title="Download PDF & Kirim ke WhatsApp"
          >
            {isSharingPdf ? <RefreshCw size={14} className="animate-spin" /> : <MessageSquare size={14} />}
            <span>
              {shareStatus === 'generating'
                ? 'Membuat PDF...'
                : shareStatus === 'uploading'
                ? 'Mengunggah...'
                : 'PDF + WA'}
            </span>
          </button>

          <button
            onClick={handleSendEmail}
            disabled={isSendingEmail}
            className="h-9 px-3.5 bg-purple-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-purple-700 disabled:opacity-50 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            title="Kirim ke Email Pelanggan"
          >
            {isSendingEmail ? <RefreshCw size={14} className="animate-spin" /> : <Mail size={14} />}
            <span>{isSendingEmail ? 'Mengirim...' : 'Email'}</span>
          </button>

          {canEdit && (
            <button
              onClick={onEdit}
              className="h-9 px-3.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-slate-200 transition-all cursor-pointer whitespace-nowrap"
            >
              <Pencil size={14} />
              <span>Edit</span>
            </button>
          )}

          <button
            onClick={handlePrintPDF}
            className="h-9 px-3.5 bg-red-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-red-700 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            title="Cetak / Simpan PDF Invoice (1 Halaman A5)"
          >
            <Printer size={14} />
            Cetak PDF
          </button>
        </div>
      </div>

      {shareStatus && shareStatus !== 'done' && (
        <div className={`mb-4 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 print:hidden ${
          shareStatus === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
        }`}>
          {shareStatus === 'error' ? <AlertTriangle size={16} className="text-rose-600" /> : <RefreshCw size={16} className="text-amber-600 animate-spin" />}
          <span>{shareMessage || 'Sedang memproses...'}</span>
        </div>
      )}

      {emailFeedback && (
        <div className={`mb-4 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 print:hidden ${
          emailFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {emailFeedback.type === 'success' ? <CheckCircle2 size={16} className="text-emerald-600" /> : <AlertTriangle size={16} className="text-rose-600" />}
          <span>{emailFeedback.message}</span>
        </div>
      )}

      {/* Main Receipt Sheet */}
      <div id="invoice-sheet" className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-md print:border-0 print:shadow-none print:p-0">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-slate-100 gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 md:gap-3">
            <img 
              src={logoEmblem} 
              alt="ALI MOTOR Emblem" 
              className="h-9 md:h-10 w-auto object-contain"
            />
            <div>
              <img 
                src={logoText} 
                alt="ALI MOTOR" 
                className="h-5 md:h-6 w-auto object-contain mb-0.5"
              />
              <p className="text-[8px] md:text-[9.5px] text-slate-900 font-black tracking-wide uppercase leading-tight">BENGKEL MESIN BENSIN DAN DIESEL</p>
              <p className="text-[7.5px] md:text-[8.5px] text-slate-800 font-bold tracking-wider uppercase leading-tight">LAS KETOK, CAT DUKO, TUNE UP</p>
            </div>
          </div>
          <div className="flex flex-row justify-between items-center w-full sm:w-auto sm:flex-col sm:items-end gap-3 sm:gap-1 mt-1 sm:mt-0 text-left sm:text-right">
            <div>
              <p className="text-[9px] md:text-[10px] text-slate-800 font-bold uppercase tracking-wider">Invoice ID</p>
              <p className="text-xs md:text-sm font-extrabold text-slate-900">{invoice.id}</p>
            </div>
            <div className="sm:mt-1">
              {getStatusBadge(invoice.status)}
            </div>
          </div>
        </div>

        {/* Date and details metadata */}
        <div className="grid grid-cols-3 gap-2 md:gap-4 py-4 border-b border-slate-100">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-800 uppercase tracking-wider block">Tanggal Transaksi</span>
            <div className="flex items-center gap-1 text-xs text-slate-800 font-semibold">
              <Calendar size={13} className="text-slate-800 shrink-0 hidden sm:block" />
              <span>{(() => {
                const dateStr = String(invoice.date || '');
                if (dateStr.includes('T')) {
                  try {
                    const d = new Date(dateStr);
                    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                  } catch {
                    return dateStr;
                  }
                }
                return dateStr;
              })()}</span>
            </div>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-800 uppercase tracking-wider block">Metode Pembayaran</span>
            <span className="text-xs text-slate-800 font-bold bg-slate-100 px-2 py-0.5 rounded-md inline-block">
              {invoice.paymentMethod || 'Tunai'}
            </span>
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold text-slate-800 uppercase tracking-wider block">Waktu Pembuatan</span>
            <span className="text-xs text-slate-800 font-semibold">
              {invoice.createdAt ? (isNaN(new Date(invoice.createdAt).getTime()) ? '' : new Date(invoice.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB') : ''}
            </span>
          </div>
        </div>

        {/* Contacts section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 border-b border-slate-100">
          {/* Data Pelanggan */}
          <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-100">
            <h3 className="font-bold text-slate-800 text-xs mb-2 flex items-center gap-1.5">
              <User size={14} className="text-red-600" />
              Data Pelanggan
            </h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-800 font-medium">Nama Lengkap</span>
                <span className="font-bold text-slate-900">{invoice.customerName || '-'}</span>
              </div>
              {invoice.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-800 font-medium">WhatsApp / Telp</span>
                  <span className="font-semibold text-slate-900">{invoice.customerPhone}</span>
                </div>
              )}
              {invoice.customerEmail && (
                <div className="flex justify-between">
                  <span className="text-slate-800 font-medium">Email Address</span>
                  <span className="font-semibold text-slate-900">{invoice.customerEmail}</span>
                </div>
              )}
            </div>
          </div>

          {/* Detail Kendaraan */}
          <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-100">
            <h3 className="font-bold text-slate-800 text-xs mb-2 flex items-center gap-1.5">
              <Car size={14} className="text-red-600" />
              Detail Kendaraan
            </h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-800 font-medium">Plat Nomor</span>
                <span className="font-extrabold text-red-600 uppercase bg-red-50 px-2 py-0.5 rounded-md border border-red-100">
                  {invoice.vehiclePlate || '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-800 font-medium">Merk / Model Motor</span>
                <span className="font-bold text-slate-900">{invoice.vehicleModel || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-800 font-medium">Odometer (KM)</span>
                <span className="font-semibold text-slate-900">{(invoice.vehicleKM || 0).toLocaleString('id-ID')} KM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Itemized list of works and items */}
        <div className="py-4">
          <h3 className="font-bold text-slate-800 text-xs mb-3">Rincian Jasa & Suku Cadang</h3>

          {/* Mobile: kartu per item */}
          <div className="md:hidden print:hidden space-y-2">
            {items.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-3">Belum ada rincian jasa atau suku cadang.</p>
            ) : (
              items.map((item, idx) => {
                const qty = item.quantity || 1;
                const unitPrice = item.unitPrice || 0;
                const lineTotal = qty * unitPrice;
                const isPart = item.type === 'Spare Part';
                return (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider inline-block whitespace-nowrap ${
                        isPart ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {item.type || 'Jasa'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        {qty} × Rp {unitPrice.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 leading-snug break-words">
                      {item.description || 'Layanan Servis'}
                    </p>
                    <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total</span>
                      <span className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                        Rp {lineTotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop & print: tabel */}
          <div className="hidden md:block print:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-900 font-bold uppercase tracking-wider pb-1.5">
                  <th className="py-1.5 pr-6 w-28 whitespace-nowrap">Jenis</th>
                  <th className="py-1.5 whitespace-nowrap">Deskripsi</th>
                  <th className="py-1.5 w-16 text-center whitespace-nowrap">Qty</th>
                  <th className="py-1.5 w-28 text-right whitespace-nowrap">Harga</th>
                  <th className="py-1.5 w-32 text-right whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/20">
                    <td className="py-2.5 pr-6 whitespace-nowrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider inline-block whitespace-nowrap ${
                        item.type === 'Spare Part' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {item.type || 'Jasa'}
                      </span>
                    </td>
                    <td className="py-2.5 font-semibold text-slate-800">{item.description || 'Layanan Servis'}</td>
                    <td className="py-2.5 text-center text-slate-800 font-semibold">{item.quantity || 1}</td>
                    <td className="py-2.5 text-right">Rp {(item.unitPrice || 0).toLocaleString('id-ID')}</td>
                    <td className="py-2.5 text-right font-bold text-slate-800">
                      Rp {((item.quantity || 1) * (item.unitPrice || 0)).toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary total */}
        <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row justify-end gap-4">
          <div className="w-full md:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-800 font-semibold">
              <span>Total Jasa Servis</span>
              <span className="text-slate-900 font-bold">{formatRupiah(totalJasa)}</span>
            </div>
            <div className="flex justify-between text-slate-800 font-semibold">
              <span>Total Spare Part</span>
              <span className="text-slate-900 font-bold">{formatRupiah(totalSparePart)}</span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between text-slate-900 font-bold">
              <span>Subtotal Keseluruhan</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-rose-600 font-bold">
                <span>Diskon</span>
                <span>-{formatRupiah(discount)}</span>
              </div>
            )}
            <div className="pt-2.5 border-t border-slate-200 flex justify-between items-center">
              <span className="font-extrabold text-red-600 text-xs">TOTAL AKHIR</span>
              <span className="font-black text-red-600 text-base">{formatRupiah(totalAkhir)}</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center pt-5 mt-6 border-t border-slate-100 space-y-1">
          <p className="text-xs text-slate-900 font-bold">Terima Kasih Atas Kepercayaan Anda Kepada ALI MOTOR</p>
          <p className="text-[11px] text-slate-800 font-medium">Jl. Jombang Raya No. 1 Kel. Pondok Pucung Kec. Pondok Aren, Tangerang Selatan - Banten 15229</p>
          <p className="text-[11px] text-red-600 font-extrabold">WA. 0877-6037-8787</p>
        </div>
      </div>

      <InvoiceImageShareModal
        invoice={showImageModal ? invoice : null}
        onClose={() => setShowImageModal(false)}
      />
    </div>
  );
}

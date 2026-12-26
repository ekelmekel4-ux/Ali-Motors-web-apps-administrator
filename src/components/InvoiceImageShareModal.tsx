/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { Invoice } from '../types';
import { buildInvoiceWaMessage, buildInvoiceWaUrl } from '../utils/invoiceMessage';
import {
  copyImageBlobToClipboard,
  generateInvoiceImageFile,
  triggerFileDownload,
} from '../utils/generateInvoiceImage';

interface InvoiceImageShareModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

function canShareFiles(file: File | null): boolean {
  if (!file) return false;
  try {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    );
  } catch {
    return false;
  }
}

function isMobileDevice(): boolean {
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

export default function InvoiceImageShareModal({ invoice, onClose }: InvoiceImageShareModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState<'wa' | 'copy' | 'share' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; message: string } | null>(null);
  const [lastWaUrl, setLastWaUrl] = useState<string | null>(null);

  // Generate gambar invoice setiap kali modal dibuka / invoice berubah
  useEffect(() => {
    if (!invoice) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    setLoading(true);
    setError(null);
    setImageUrl(null);
    setImageFile(null);
    setFeedback(null);
    setLastWaUrl(null);
    setMessage(buildInvoiceWaMessage(invoice));

    generateInvoiceImageFile(invoice)
      .then((file) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file);
        setImageFile(file);
        setImageUrl(objectUrl);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || 'Gagal membuat gambar invoice.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [invoice]);

  // Tutup dengan tombol Escape
  useEffect(() => {
    if (!invoice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [invoice, busy, onClose]);

  if (!invoice) return null;

  const mobile = isMobileDevice();
  const nativeShareSupported = canShareFiles(imageFile);

  const handleDownload = () => {
    if (!imageFile) return;
    triggerFileDownload(imageFile);
    setFeedback({ type: 'success', message: `Gambar invoice diunduh sebagai ${imageFile.name}.` });
  };

  const handleCopy = async () => {
    if (!imageFile || busy) return;
    setBusy('copy');
    setFeedback(null);
    const ok = await copyImageBlobToClipboard(imageFile);
    setBusy(null);
    setFeedback(
      ok
        ? { type: 'success', message: 'Gambar invoice disalin ke clipboard. Tempel (Ctrl+V) di kolom chat WhatsApp lalu kirim.' }
        : { type: 'error', message: 'Browser ini tidak mengizinkan salin gambar otomatis. Gunakan tombol Unduh Gambar lalu lampirkan manual.' }
    );
  };

  const handleNativeShare = async () => {
    if (!invoice || !imageFile || busy) return;
    const text = message.trim() || buildInvoiceWaMessage(invoice);
    setBusy('share');
    setFeedback(null);
    setLastWaUrl(buildInvoiceWaUrl(invoice, text));
    try {
      await navigator.share({
        files: [imageFile],
        text,
        title: `Invoice ${invoice.id} - ALI MOTOR`,
      });
      setFeedback({
        type: 'success',
        message: 'Gambar invoice + pesan dikirim ke menu berbagi. Pilih WhatsApp untuk mengirimkannya.',
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setFeedback({ type: 'info', message: 'Berbagi dibatalkan.' });
      } else {
        setFeedback({
          type: 'error',
          message: 'Gagal membuka menu berbagi perangkat. Gunakan tombol "Kirim ke WhatsApp".',
        });
      }
    } finally {
      setBusy(null);
    }
  };

  /**
   * Fallback desktop / browser tanpa Web Share file:
   * unduh gambar + salin ke clipboard + buka WhatsApp dengan template pesan.
   */
  const runWaFallback = async (waUrl: string, preOpened: Window | null) => {
    if (!imageFile) return;

    triggerFileDownload(imageFile);
    let copied = await copyImageBlobToClipboard(imageFile);
    if (!copied) {
      // Tab WhatsApp yang baru dibuka bisa merebut fokus; fokuskan kembali tab ini lalu coba salin lagi.
      try {
        window.focus();
      } catch {
        // abaikan
      }
      await new Promise((resolve) => setTimeout(resolve, 60));
      copied = await copyImageBlobToClipboard(imageFile);
    }

    let opened = false;
    if (preOpened) {
      try {
        preOpened.opener = null;
        preOpened.location.href = waUrl;
        opened = true;
      } catch {
        opened = false;
      }
    }
    if (!opened) {
      const win = window.open(waUrl, '_blank');
      opened = !!win;
    }

    const hint = opened
      ? ''
      : ' Jika WhatsApp tidak terbuka otomatis, klik tautan "Buka WhatsApp di tab baru" di bawah.';

    setFeedback(
      copied
        ? {
            type: 'success',
            message: `Gambar invoice diunduh & disalin ke clipboard. Di WhatsApp yang terbuka, tempel gambar (Ctrl+V) di kolom chat lalu klik kirim.${hint}`,
          }
        : {
            type: 'info',
            message: `Gambar invoice diunduh. Di WhatsApp yang terbuka, lampirkan gambar dari folder Unduhan (ikon klip) lalu klik kirim.${hint}`,
          }
    );
  };

  const handleSendWhatsApp = async () => {
    if (!invoice || !imageFile || busy) return;
    const text = message.trim() || buildInvoiceWaMessage(invoice);
    const waUrl = buildInvoiceWaUrl(invoice, text);
    setLastWaUrl(waUrl);
    setFeedback(null);

    // Di perangkat mobile: bagikan gambar + pesan langsung ke aplikasi (WhatsApp) via Web Share API
    if (mobile && nativeShareSupported) {
      setBusy('wa');
      try {
        await navigator.share({
          files: [imageFile],
          text,
          title: `Invoice ${invoice.id} - ALI MOTOR`,
        });
        setFeedback({
          type: 'success',
          message: 'Gambar invoice + pesan dikirim ke menu berbagi. Pilih WhatsApp untuk mengirimkannya.',
        });
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setFeedback({ type: 'info', message: 'Berbagi dibatalkan.' });
        } else {
          await runWaFallback(waUrl, null);
        }
      } finally {
        setBusy(null);
      }
      return;
    }

    setBusy('wa');
    // Buka tab lebih dulu (sinkron di dalam klik) agar tidak diblokir popup blocker
    const preOpened = window.open('about:blank', '_blank');
    await runWaFallback(waUrl, preOpened);
    setBusy(null);
  };

  const modal = (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Bagikan Invoice ${invoice.id}`}
        className="w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl animate-fade-in"
        style={{ backgroundColor: '#ffffff' }}
      >
        {/* Header modal */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 md:px-6">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-base md:text-lg font-extrabold text-slate-800">
              <ImageIcon size={18} className="text-red-600 shrink-0" />
              Gambar Invoice &amp; Kirim WhatsApp
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 truncate">
              Invoice <span className="font-bold text-red-600">{invoice.id}</span> — {invoice.customerName || 'Pelanggan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!!busy}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            title="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-2 md:p-6">
          {/* Kolom kiri: preview gambar */}
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Preview Gambar Invoice</span>
              {imageFile && (
                <span className="text-[10px] font-semibold text-slate-400">PNG • siap dibagikan</span>
              )}
            </div>
            <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100/70 p-3">
              {loading ? (
                <div className="flex flex-col items-center gap-2 text-xs font-semibold text-slate-500">
                  <RefreshCw size={22} className="animate-spin text-red-600" />
                  Membuat gambar invoice...
                </div>
              ) : error ? (
                <div className="flex flex-col items-center gap-2 px-4 text-center text-xs font-semibold text-rose-600">
                  <AlertTriangle size={24} />
                  {error}
                </div>
              ) : imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`Invoice ${invoice.id}`}
                  className="max-h-[58vh] w-auto max-w-full rounded-lg border border-slate-200 bg-white shadow-sm"
                />
              ) : null}
            </div>
          </div>

          {/* Kolom kanan: template pesan + aksi */}
          <div className="flex min-w-0 flex-col">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Template Pesan WhatsApp</span>
              <button
                type="button"
                onClick={() => setMessage(buildInvoiceWaMessage(invoice))}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                title="Kembalikan template pesan awal"
              >
                <RotateCcw size={12} /> Reset
              </button>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={11}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-xs leading-relaxed text-slate-700 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 font-medium"
              placeholder="Tulis pesan WhatsApp..."
            />
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-400">
              Pesan ini dikirim bersama gambar invoice. Di HP (Android/iPhone) gambar + pesan langsung dibagikan lewat
              menu berbagi ke WhatsApp. Di desktop, gambar otomatis diunduh &amp; disalin — tempel dengan Ctrl+V di chat
              WhatsApp yang terbuka.
            </p>

            {feedback && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
                  feedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : feedback.type === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={!imageFile || loading || !!busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-green-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {busy === 'wa' ? <RefreshCw size={17} className="animate-spin" /> : <MessageSquare size={17} />}
                {busy === 'wa' ? 'Menyiapkan...' : 'Kirim ke WhatsApp'}
              </button>

              {nativeShareSupported && !mobile && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={!imageFile || loading || !!busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {busy === 'share' ? <RefreshCw size={15} className="animate-spin" /> : <Share2 size={15} />}
                  Bagikan lewat aplikasi perangkat
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!imageFile || loading}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-all hover:border-red-200 hover:text-red-600 hover:bg-red-50/40 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Download size={15} /> Unduh Gambar
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!imageFile || loading || !!busy}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-all hover:border-red-200 hover:text-red-600 hover:bg-red-50/40 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {busy === 'copy' ? <RefreshCw size={15} className="animate-spin" /> : <Copy size={15} />}
                  Salin Gambar
                </button>
              </div>

              {lastWaUrl && (
                <a
                  href={lastWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 text-center text-[11px] font-bold text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
                >
                  Buka WhatsApp di tab baru
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

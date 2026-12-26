import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, X, RefreshCw, CheckCircle2, Rocket } from 'lucide-react';
import { APP_VERSION, CURRENT_RELEASE, ReleaseInfo, compareVersions } from '../release';

const SEEN_VERSION_KEY = 'alimotor_seen_version';
const OPEN_RELEASE_EVENT = 'alimotor:open-release-notes';

export const openReleaseNotes = () => {
  window.dispatchEvent(new Event(OPEN_RELEASE_EVENT));
};

function formatReleaseDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Popup pembaruan versi. Info rilis dibaca dari /version.json (server),
 * sehingga semua perangkat membaca versi terbaru yang sama.
 */
export default function VersionUpdatePopup() {
  const [info, setInfo] = useState<ReleaseInfo | null>(null);
  const [needsReload, setNeedsReload] = useState(false);
  const [open, setOpen] = useState(false);
  const remoteRef = useRef<ReleaseInfo | null>(null);

  useEffect(() => {
    let active = true;

    const handleManualOpen = () => {
      const remote = remoteRef.current;
      const chosen = remote ?? CURRENT_RELEASE;
      setInfo(chosen);
      setNeedsReload(!!remote && compareVersions(remote.version, APP_VERSION) > 0);
      setOpen(true);
    };
    window.addEventListener(OPEN_RELEASE_EVENT, handleManualOpen);

    (async () => {
      let release: ReleaseInfo = CURRENT_RELEASE;
      let remoteNewer = false;

      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.version === 'string' && Array.isArray(data.notes)) {
            const remote = data as ReleaseInfo;
            remoteRef.current = remote;
            const cmp = compareVersions(remote.version, APP_VERSION);
            if (cmp > 0) {
              release = remote;
              remoteNewer = true;
            } else if (cmp === 0) {
              release = remote;
            }
          }
        }
      } catch {
        // Offline / gagal ambil dari server: tetap pakai catatan rilis bawaan aplikasi.
      }

      if (!active) return;

      if (remoteNewer) {
        setInfo(release);
        setNeedsReload(true);
        setOpen(true);
        return;
      }

      let seen: string | null = null;
      try {
        seen = localStorage.getItem(SEEN_VERSION_KEY);
      } catch {
        seen = null;
      }
      if (seen !== release.version) {
        setInfo(release);
        setNeedsReload(false);
        setOpen(true);
      }
    })();

    return () => {
      active = false;
      window.removeEventListener(OPEN_RELEASE_EVENT, handleManualOpen);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    if (info && !needsReload) {
      try {
        localStorage.setItem(SEEN_VERSION_KEY, info.version);
      } catch {
        // abaikan bila localStorage tidak tersedia
      }
    }
    setOpen(false);
  }, [info, needsReload]);

  if (!open || !info) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-modal-title"
      onClick={handleDismiss}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl bg-[#ffffff] shadow-2xl shadow-slate-900/30 border border-[#e2e8f0] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-br from-red-600 via-red-600 to-rose-600 px-5 sm:px-6 pt-5 pb-5 text-white">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup pemberitahuan pembaruan"
            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-white/85">
            <Sparkles size={13} />
            Pembaruan Versi
          </div>

          <div className="mt-2.5 flex items-center gap-3 pr-8">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/25">
              <Rocket size={21} />
            </div>
            <div className="min-w-0">
              <h2 id="release-modal-title" className="text-lg font-extrabold leading-tight">
                {needsReload ? 'Versi Baru Tersedia' : 'Ada yang Baru!'}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/25 bg-white/20 px-2.5 py-0.5 text-[11px] font-bold leading-none">
                  v{info.version}
                </span>
                {info.releasedAt && (
                  <span className="text-[11px] font-medium text-white/85">
                    {formatReleaseDate(info.releasedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-5">
          {info.title && (
            <p className="mb-3 text-sm font-bold text-[#1e293b] leading-snug">{info.title}</p>
          )}

          {needsReload && (
            <div className="mb-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3 py-2.5 text-[11px] font-semibold text-[#92400e] leading-relaxed">
              Perangkat ini masih menjalankan v{APP_VERSION}. Muat ulang halaman untuk memakai versi terbaru.
            </div>
          )}

          <ul className="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
            {info.notes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs font-medium text-[#334155] leading-relaxed">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-red-600" />
                <span>{note}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex gap-2">
            {needsReload ? (
              <>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="flex-1 h-11 rounded-xl border border-[#e2e8f0] bg-[#ffffff] text-xs font-bold text-[#475569] hover:bg-[#f8fafc] transition-all cursor-pointer"
                >
                  Nanti
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="flex-[1.5] h-11 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-red-700 active:scale-[0.99] shadow-sm shadow-red-600/20 transition-all cursor-pointer"
                >
                  <RefreshCw size={15} />
                  Muat Ulang Sekarang
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleDismiss}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white text-sm font-bold hover:from-red-500 hover:to-rose-500 active:scale-[0.99] shadow-sm shadow-red-600/20 transition-all cursor-pointer"
              >
                Oke, Mengerti
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

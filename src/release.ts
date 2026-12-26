/**
 * Informasi rilis aplikasi Ali Motor.
 * Satu sumber kebenaran untuk versi yang tampil di UI dan file /version.json
 * yang dibaca semua perangkat saat aplikasi dibuka.
 */

export interface ReleaseInfo {
  version: string;
  releasedAt: string;
  title: string;
  notes: string[];
}

export const CURRENT_RELEASE: ReleaseInfo = {
  version: '1.1.0',
  releasedAt: '2026-12-27',
  title: 'Fitur invoice lebih lengkap & tampilan mobile lebih rapi',
  notes: [
    'Export invoice sebagai gambar PNG dan kirim langsung ke WhatsApp',
    'Kirim PDF invoice lewat WhatsApp atau email pelanggan',
    'Tombol Edit Invoice jadi aksi utama di mobile',
    'Rincian jasa & spare part lebih rapi dan mudah dibaca di HP',
    'Kartu pelanggan bisa diklik untuk melihat riwayat servis',
    'Edit katalog layanan dan pengaman perubahan di form invoice',
    'Logo resmi Ali Motor tampil di gambar invoice',
  ],
};

export const APP_VERSION = CURRENT_RELEASE.version;

/** Bandingkan dua versi semver sederhana. Mengembalikan >0 jika a lebih baru dari b. */
export function compareVersions(a: string, b: string): number {
  const parse = (v: string) => v.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

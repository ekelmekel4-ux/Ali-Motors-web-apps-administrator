# 🛠️ Workshop Pro - Sistem Manajemen & Invoice Bengkel

Aplikasi web modern berbasis React dan TypeScript untuk membantu pemilik bengkel mengelola pelanggan, inventaris jasa/katalog layanan, pembuatan invoice (tagihan), serta pemantauan pendapatan melalui Dashboard interaktif.

## 🚀 Fitur Utama

- **📊 Dashboard Interaktif**: 
  - Ringkasan pendapatan harian dan bulanan.
  - Grafik tren pendapatan bulanan.
  - Statistik status tagihan (Lunas, Belum Bayar, Terlambat).
- **👥 Manajemen Pelanggan (Customer)**: 
  - Pencatatan data pelanggan lengkap.
  - Informasi nomor plat kendaraan pelanggan (`vehiclePlate`) untuk kemudahan pelacakan servis otomotif.
- **💼 Katalog Layanan (Services)**: 
  - Pengelolaan daftar jasa servis dan produk suku cadang bengkel.
- **📝 Form Invoice & Kasir**: 
  - Pembuatan invoice/tagihan secara cepat dan detail.
  - Kalkulasi otomatis subtotal, diskon, dan total tagihan.
  - Ekspor/cetak laporan invoice dalam format Excel.

## 🛠️ Teknologi yang Digunakan

- **Frontend**: React.js (TypeScript) & Vite
- **Styling**: Vanilla CSS (Premium & Custom UI Aesthetics)
- **State Management**: React Hooks (`useMemo`, `useState`, `useEffect`)

---

## 💻 Cara Menjalankan secara Lokal

### Prasyarat
Pastikan komputer Anda sudah terinstal **Node.js** dan **npm**.

### Langkah-langkah:
1. **Instal dependensi proyek:**
   ```bash
   npm install
   ```

2. **Jalankan server pengembangan (development server):**
   ```bash
   npm run dev
   ```

3. **Buka di browser:**
   Akses url lokal yang muncul di terminal (biasanya `http://localhost:5173`).

---

## ⚙️ Cara Update Perubahan ke GitHub Anda

Setiap kali Anda mengubah file di proyek ini, Anda bisa mengunggahnya kembali ke GitHub menggunakan 3 langkah Git standar ini di terminal:

1. **Pilih file yang diubah:**
   ```bash
   git add .
   ```
2. **Kunci perubahan dengan catatan (Commit):**
   ```bash
   git commit -m "Catatan tentang apa yang Anda ubah"
   ```
3. **Kirim ke GitHub (Push):**
   ```bash
   git push
   ```

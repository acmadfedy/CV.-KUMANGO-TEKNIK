# CV. Kumango Teknik — Website & Sistem Informasi (React + Vite)

Website company profile, katalog barang & jasa, pemesanan/checkout, pengajuan konsultasi jasa, dan Panel Administrator.
Fiturnya disusun mengikuti dokumen **Use Case Diagram, Use Case Specification dan Use Case Scenario (UC-01 – UC-20)**.

## Cara menjalankan (Windows / macOS / Linux)

Syarat: Node.js 18 atau lebih baru (https://nodejs.org).

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal, biasanya http://localhost:5173.
Untuk versi produksi: `npm run build` (hasilnya ada di folder `dist/`), lalu `npm run preview` untuk mencobanya.

## Akun demo

| Peran | Email | Kata sandi |
|---|---|---|
| Pembeli | `pembeli@demo.id` | `Demo1234` |
| Administrator | `admin` atau `admin@kumangoteknik.com` | `Admin2026` |

Panel Administrator: `http://localhost:5173/#/admin` (tautannya juga ada di footer).
Di halaman login admin ada tombol **Isi otomatis akun demo**. Bila login tetap gagal karena data lama tersimpan di browser, klik **Reset data demo di browser ini**.
Tombol **Reset data demo** di sidebar admin mengembalikan semua data ke kondisi awal.

## Peta use case → halaman

**Pembeli / pengunjung**

| UC | Fitur | Rute |
|---|---|---|
| UC-01 | Profil & legalitas, unduh PDF ber-watermark | `#/profil` |
| UC-02 | Sertifikasi & data teknisi (klik kanan dinonaktifkan, tanpa kontak pribadi) | `#/sertifikasi` |
| UC-03 | Portofolio: filter 4 bidang, 12 per halaman, halaman detail | `#/portofolio` |
| UC-04 | Katalog barang & jasa: badge stok, pencarian, urut harga | `#/katalog` |
| UC-05 | Registrasi (validasi email/HP/kata sandi, verifikasi bot versi demo) | `#/daftar` |
| UC-06 | Login: kunci 15 menit setelah 5x gagal, sesi habis setelah 2 jam tanpa aktivitas, lupa password | `#/login` |
| UC-07 | Profil pelanggan, foto JPG/PNG ≤2MB, ganti kata sandi | `#/akun/profil` |
| UC-08 | Keranjang & checkout, invoice INV-YYYYMMDD-XXX, stok dikunci 24 jam | `#/keranjang`, `#/checkout` |
| UC-09 | Payment gateway VA/QRIS/e-wallet (simulasi), kuitansi PDF, batal otomatis saat kedaluwarsa | `#/bayar/:invoice` |
| UC-10 | Riwayat pesanan, "Pesanan Diterima", ajukan refund/komplain | `#/akun/pesanan` |
| UC-11 | Pengajuan konsultasi jasa (bidang, skala, berkas PDF/ZIP ≤10MB, survei minimal H+2) | `#/pengajuan-jasa`, `#/akun/pengajuan` |

**Administrator** (`#/admin`)

| UC | Fitur |
|---|---|
| UC-12 | Login admin ("Akses Ditolak" bila salah) |
| UC-13 | Kelola profil, visi-misi, kontak, unggah dokumen legalitas (PDF saja) |
| UC-14 | CRUD portofolio (foto wajib, maks. 5, konfirmasi hapus) |
| UC-15 | Master barang (SKU unik, tidak boleh minus, stock opname) |
| UC-16 | Master jasa (sub-layanan untuk 4 bidang) |
| UC-17 | Data pelanggan: cari, suspend/aktifkan, riwayat aktivitas |
| UC-18 | Input resi → status Dikirim, SLA 2×24 jam, setujui refund dengan bukti transfer |
| UC-19 | Tinjau pengajuan, tugaskan teknisi, konfirmasi atau sesuaikan jadwal, unggah RAB (PDF), selesai/tolak |
| UC-20 | Laporan penjualan/jasa per periode: grafik, tabel, cetak/PDF dengan kop surat, export Excel |

## Batasan versi ini (harap dibaca)

- **Belum ada server/backend.** Semua data (akun, pesanan, pengajuan, master data) disimpan di *localStorage* browser.
  Struktur datanya ada di `src/lib/db.ts` dan sudah menyerupai tabel basis data, jadi siap dipindahkan ke backend (mis. Laravel/Express + MySQL).
- **Pembayaran adalah simulasi.** Tidak ada transaksi uang nyata. Untuk produksi, sambungkan ke payment gateway resmi (mis. Midtrans/Xendit) beserta webhook-nya.
- **Verifikasi bot dan "lupa password" masih versi demo.** reCAPTCHA dan pengiriman email membutuhkan backend.
- **Harga produk adalah contoh.** Admin dapat mengubahnya di Master Data Barang sesuai harga resmi perusahaan.
- Foto proyek berasal dari folder `public/assets/projects` milik perusahaan. Gambar ilustrasi lain diberi keterangan.

## Catatan pengujian

Yang sudah dijalankan di lingkungan pengembang:

- Pemeriksaan tipe TypeScript. Tipe React-nya memakai *stub*, karena tipe resmi tidak bisa diunduh tanpa internet.
- Bundle dengan esbuild.
- Tes end-to-end otomatis di Chromium (Playwright): **69 dari 69 langkah lulus, tanpa error JavaScript.** Cakupannya UC-01 sampai UC-20:
  - **UC-05 Registrasi:** validasi, email duplikat, kata sandi lemah, verifikasi bot.
  - **UC-06 Login:** kunci 15 menit setelah 5 kali gagal.
  - **UC-07 Profil:** foto >2MB ditolak, bidang wajib.
  - **UC-08 Checkout:** stok dikunci, stok habis.
  - **UC-09 Pembayaran:** kedaluwarsa melepas stok kembali, gangguan API lalu coba ulang, kuitansi.
  - **UC-11 Pengajuan jasa:** survei H+1 ditolak, berkas >10MB ditolak.
  - **UC-13 Legalitas:** berkas non-PDF ditolak.
  - **UC-14 Portofolio:** foto wajib, maksimal 5 foto, konfirmasi hapus.
  - **UC-15 Master barang:** harga minus ditolak, SKU unik, stock opname.
  - **UC-16 Master jasa:** nama layanan wajib.
  - **UC-17 Pelanggan:** suspend memblokir login.
  - **UC-18 Pesanan:** resi tidak valid, status Dikirim, refund dengan bukti transfer.
  - **UC-19 Konsultasi:** jadwal, jadwal bentrok, RAB PDF, selesai, ditolak.
  - **UC-20 Laporan:** periode kosong, kop surat, export Excel.
  - **UC-10 Riwayat pesanan:** pesanan diterima, ajukan refund.
- Pengecekan visual: genset 3D di beranda tampil, tampilan HP 390px.

Untuk demo, ada dua tombol tambahan:
- **"Demo: simulasikan batas waktu habis"** di halaman pembayaran.
- **"Mode uji: gangguan API payment gateway"** di dashboard admin.

`npm install` dan `vite build` **belum** dijalankan karena lingkungan pengembang tidak punya akses internet. Jalankan `npm run build` di komputer Anda. Bila muncul error, kirimkan pesannya.

## Struktur

```
src/
  App.tsx            router (hash) + layout
  lib/db.ts          basis data demo, seed data perusahaan
  lib/app.ts         sesi, login, validasi, generator PDF
  components/        Header/Footer, komponen UI
  pages/Home.tsx     beranda (desain + genset 3D interaktif)
  pages/Public.tsx   UC-01 – UC-06
  pages/Buyer.tsx    UC-07 – UC-11
  pages/Admin.tsx    UC-12 – UC-20
public/genset/       model generator 3D
docs/                use case diagram (PNG, SVG, PlantUML) sesuai fitur aplikasi
```

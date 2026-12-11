# CV. Kumango Teknik — Paket Lengkap Frontend (Sesuai Desain) + Backend PHP 8.5.13 & MySQL XAMPP

Paket ini menggabungkan tampilan **100% sesuai desain React + Genset 3D** dengan **Backend API PHP 8.5.13 + Database MySQL (`db_kumango_teknik`)** di XAMPP.

## Langkah Instalasi (Tinggal Pakai)

1. **Ekstrak ke `htdocs`:**
   Ekstrak folder `kumango-teknik` ini ke dalam `C:\xampp\htdocs\kumango-teknik\`.

2. **Nyalakan XAMPP:**
   Buka **XAMPP Control Panel**, lalu klik **Start** pada **Apache** dan **MySQL**.

3. **Import Database di phpMyAdmin:**
   - Buka browser ke `http://localhost/phpmyadmin`
   - Klik tab **Import**
   - Pilih file `C:\xampp\htdocs\kumango-teknik\database\db_kumango_teknik.sql`
   - Klik tombol **Import / Go** (otomatis membuat database `db_kumango_teknik` beserta 11 tabel relasional).

4. **Build Tampilan React (Cukup Sekali):**
   - Pastikan **Node.js** (versi 18+) sudah terpasang di komputer.
   - Klik dua kali file **`setup-xampp.bat`** di dalam folder `C:\xampp\htdocs\kumango-teknik\` (atau buka terminal di VS Code lalu jalankan `npm install` kemudian `npm run build` dan salin isi folder `dist/` ke `C:\xampp\htdocs\kumango-teknik\`).

5. **Buka Website:**
   Akses **`http://localhost/kumango-teknik/`** di browser. Saat pertama kali dibuka, seluruh data awal perusahaan, katalog produk, jasa, dan portofolio otomatis terisi ke tabel MySQL `db_kumango_teknik`.

## Akun Login Bawaan
- **Administrator (`http://localhost/kumango-teknik/#/admin`):**
  - Email / Username: `admin@kumangoteknik.com` atau `admin`
  - Kata Sandi: `Admin2026`
- **Pembeli (`http://localhost/kumango-teknik/#/login`):**
  - Email: `pembeli@demo.id`
  - Kata Sandi: `Demo1234`

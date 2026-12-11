-- =========================================================================
-- DATABASE: db_kumango_teknik (12 TABEL RELASIONAL - SINKRON DENGAN REACT + 3D GENSET)
-- =========================================================================

CREATE DATABASE IF NOT EXISTS `db_kumango_teknik`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_kumango_teknik`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `pengajuan_jasa`;
DROP TABLE IF EXISTS `pembayaran`;
DROP TABLE IF EXISTS `pesanan`;
DROP TABLE IF EXISTS `keranjang`;
DROP TABLE IF EXISTS `pengguna`;
DROP TABLE IF EXISTS `jasa`;
DROP TABLE IF EXISTS `barang`;
DROP TABLE IF EXISTS `portofolio`;
DROP TABLE IF EXISTS `teknisi`;
DROP TABLE IF EXISTS `sertifikasi`;
DROP TABLE IF EXISTS `legalitas`;
DROP TABLE IF EXISTS `perusahaan`;
DROP TABLE IF EXISTS `app_state_sync`;
DROP TABLE IF EXISTS `layanan_jasa`;
DROP TABLE IF EXISTS `produk`;
DROP TABLE IF EXISTS `profil_perusahaan`;
DROP TABLE IF EXISTS `sertifikat`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `perusahaan` (
  `id_perusahaan` VARCHAR(10) NOT NULL,
  `nama_perusahaan` VARCHAR(100) NOT NULL,
  `visi_misi` TEXT NULL,
  `sejarah` TEXT NULL,
  `alamat_kantor` VARCHAR(255) NULL,
  `kontak_resmi` VARCHAR(100) NULL,
  PRIMARY KEY (`id_perusahaan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `legalitas` (
  `id_legalitas` VARCHAR(10) NOT NULL,
  `id_perusahaan` VARCHAR(10) NOT NULL,
  `jenis_dokumen` ENUM('akta','NIB','SIUP','NPWP','lainnya') NOT NULL,
  `nomor_dokumen` VARCHAR(50) NULL,
  `path_file_pdf` VARCHAR(255) NULL,
  PRIMARY KEY (`id_legalitas`),
  KEY `fk_legalitas_perusahaan` (`id_perusahaan`),
  CONSTRAINT `fk_legalitas_perusahaan` FOREIGN KEY (`id_perusahaan`) REFERENCES `perusahaan` (`id_perusahaan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `sertifikasi` (
  `id_sertifikasi` VARCHAR(10) NOT NULL,
  `id_perusahaan` VARCHAR(10) NOT NULL,
  `nama_sertifikasi` VARCHAR(100) NOT NULL,
  `jenis_sertifikasi` ENUM('ISO','SKT','SKA','lainnya') NOT NULL,
  `gambar_sertifikat` VARCHAR(255) NULL,
  PRIMARY KEY (`id_sertifikasi`),
  KEY `fk_sertifikasi_perusahaan` (`id_perusahaan`),
  CONSTRAINT `fk_sertifikasi_perusahaan` FOREIGN KEY (`id_perusahaan`) REFERENCES `perusahaan` (`id_perusahaan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `teknisi` (
  `id_teknisi` VARCHAR(10) NOT NULL,
  `id_perusahaan` VARCHAR(10) NOT NULL,
  `nama_teknisi` VARCHAR(100) NOT NULL,
  `bidang_keahlian` VARCHAR(100) NULL,
  `kualifikasi` TEXT NULL,
  `status_ketersediaan` ENUM('tersedia','bertugas','tidak_tersedia') NOT NULL DEFAULT 'tersedia',
  PRIMARY KEY (`id_teknisi`),
  KEY `fk_teknisi_perusahaan` (`id_perusahaan`),
  CONSTRAINT `fk_teknisi_perusahaan` FOREIGN KEY (`id_perusahaan`) REFERENCES `perusahaan` (`id_perusahaan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `portofolio` (
  `id_portofolio` VARCHAR(10) NOT NULL,
  `id_perusahaan` VARCHAR(10) NOT NULL,
  `judul_proyek` VARCHAR(150) NOT NULL,
  `kategori_bidang` ENUM('Electrical','Mechanical','Civil Work','Engineering') NOT NULL,
  `nama_klien` VARCHAR(100) NULL,
  `lokasi` VARCHAR(150) NULL,
  `deskripsi_hasil` TEXT NULL,
  `daftar_foto` TEXT NULL,
  PRIMARY KEY (`id_portofolio`),
  KEY `fk_portofolio_perusahaan` (`id_perusahaan`),
  CONSTRAINT `fk_portofolio_perusahaan` FOREIGN KEY (`id_perusahaan`) REFERENCES `perusahaan` (`id_perusahaan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `barang` (
  `id_barang` VARCHAR(10) NOT NULL,
  `kode_barang` VARCHAR(30) NOT NULL,
  `nama_produk` VARCHAR(150) NOT NULL,
  `kategori` VARCHAR(50) NULL,
  `harga` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `jumlah_stok` INT(10) NOT NULL DEFAULT 0,
  `spesifikasi_teknik` TEXT NULL,
  `status_stok` ENUM('tersedia','habis','tidak_aktif') NOT NULL DEFAULT 'tersedia',
  `foto_produk` VARCHAR(255) NULL,
  PRIMARY KEY (`id_barang`),
  UNIQUE KEY `uq_kode_barang` (`kode_barang`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `jasa` (
  `id_jasa` VARCHAR(10) NOT NULL,
  `kategori_bidang` ENUM('Electrical','Mechanical','Civil Work','Engineering') NOT NULL,
  `nama_layanan` VARCHAR(150) NOT NULL,
  `informasi_estimasi` VARCHAR(255) NULL,
  PRIMARY KEY (`id_jasa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengguna` (
  `id_pengguna` VARCHAR(10) NOT NULL,
  `nama_lengkap` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `nomor_telepon` VARCHAR(20) NULL,
  `alamat` VARCHAR(255) NULL,
  `hash_password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin','pembeli') NOT NULL DEFAULT 'pembeli',
  `status_akun` ENUM('aktif','nonaktif','terkunci') NOT NULL DEFAULT 'aktif',
  `path_foto` VARCHAR(255) NULL,
  `jumlah_gagal_login` TINYINT(3) NOT NULL DEFAULT 0,
  `batas_kunci_sampai` DATETIME NULL,
  `tanggal_registrasi` DATETIME NOT NULL,
  `token_reset` VARCHAR(255) NULL,
  `token_reset_kedaluwarsa` DATETIME NULL,
  PRIMARY KEY (`id_pengguna`),
  UNIQUE KEY `uq_email_pengguna` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `keranjang` (
  `id_keranjang` VARCHAR(10) NOT NULL,
  `id_pengguna` VARCHAR(10) NOT NULL,
  `subtotal` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `total_belanja` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `daftar_item` TEXT NULL,
  PRIMARY KEY (`id_keranjang`),
  UNIQUE KEY `uq_keranjang_pengguna` (`id_pengguna`),
  CONSTRAINT `fk_keranjang_pengguna` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna` (`id_pengguna`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pesanan` (
  `id_pesanan` VARCHAR(10) NOT NULL,
  `id_pengguna` VARCHAR(10) NOT NULL,
  `nomor_invoice` VARCHAR(20) NOT NULL,
  `alamat_pengiriman` VARCHAR(255) NOT NULL,
  `kanal_pembayaran` VARCHAR(30) NULL,
  `total_tagihan` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `ekspedisi` VARCHAR(30) NULL,
  `nomor_resi` VARCHAR(40) NULL,
  `status_pesanan` ENUM('menunggu_pembayaran','dibayar','diproses','dikirim','selesai','dibatalkan','refund') NOT NULL DEFAULT 'menunggu_pembayaran',
  `alasan_refund` TEXT NULL,
  `tanggal_pesanan` DATETIME NOT NULL,
  `batas_bayar` DATETIME NULL,
  `tanggal_lunas` DATETIME NULL,
  `daftar_item` TEXT NULL,
  PRIMARY KEY (`id_pesanan`),
  UNIQUE KEY `uq_nomor_invoice` (`nomor_invoice`),
  KEY `fk_pesanan_pengguna` (`id_pengguna`),
  CONSTRAINT `fk_pesanan_pengguna` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna` (`id_pengguna`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pembayaran` (
  `id_pembayaran` VARCHAR(10) NOT NULL,
  `id_pesanan` VARCHAR(10) NOT NULL,
  `nomor_invoice` VARCHAR(20) NULL,
  `kode_bayar` VARCHAR(40) NULL,
  `nominal_tagihan` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `status_pembayaran` ENUM('menunggu','berhasil','gagal','kedaluwarsa','refund') NOT NULL DEFAULT 'menunggu',
  `batas_kedaluwarsa` DATETIME NULL,
  `nomor_kuitansi` VARCHAR(30) NULL,
  `path_bukti_refund` VARCHAR(255) NULL,
  PRIMARY KEY (`id_pembayaran`),
  UNIQUE KEY `uq_pembayaran_pesanan` (`id_pesanan`),
  CONSTRAINT `fk_pembayaran_pesanan` FOREIGN KEY (`id_pesanan`) REFERENCES `pesanan` (`id_pesanan`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pengajuan_jasa` (
  `id_pengajuan` VARCHAR(10) NOT NULL,
  `id_pengguna` VARCHAR(10) NOT NULL,
  `id_jasa` VARCHAR(10) NOT NULL,
  `kategori_bidang` ENUM('Electrical','Mechanical','Civil Work','Engineering') NOT NULL,
  `skala_proyek` ENUM('rumah','gedung','perusahaan','lainnya') NOT NULL,
  `deskripsi_teknis` TEXT NULL,
  `path_berkas` VARCHAR(255) NULL,
  `jadwal_survei` DATE NULL,
  `path_rab` VARCHAR(255) NULL,
  `status_pengajuan` ENUM('menunggu','diproses','diterima','ditolak','selesai','dibatalkan') NOT NULL DEFAULT 'menunggu',
  `alasan_penolakan` TEXT NULL,
  `tanggal_pengajuan` DATETIME NOT NULL,
  `tim_teknisi` TEXT NULL,
  PRIMARY KEY (`id_pengajuan`),
  KEY `fk_pengajuan_pengguna` (`id_pengguna`),
  KEY `fk_pengajuan_jasa` (`id_jasa`),
  CONSTRAINT `fk_pengajuan_pengguna` FOREIGN KEY (`id_pengguna`) REFERENCES `pengguna` (`id_pengguna`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_pengajuan_jasa` FOREIGN KEY (`id_jasa`) REFERENCES `jasa` (`id_jasa`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

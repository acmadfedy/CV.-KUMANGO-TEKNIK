<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function mapCatToDb(string $cat): string {
    return match ($cat) {
        'Civil', 'Civil Work' => 'Civil Work',
        'Electrical'          => 'Electrical',
        'Mechanical'          => 'Mechanical',
        default               => 'Engineering',
    };
}

function mapCatFromDb(string $cat): string {
    return $cat === 'Civil Work' ? 'Civil' : $cat;
}

if ($method === 'GET') {
    $cntPerusahaan = (int) $pdo->query('SELECT COUNT(*) FROM perusahaan')->fetchColumn();
    $cntBarang     = (int) $pdo->query('SELECT COUNT(*) FROM barang')->fetchColumn();

    if ($cntPerusahaan === 0 && $cntBarang === 0) {
        echo json_encode(['seeded' => false], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // 1. Perusahaan & Legalitas
    $rowP = $pdo->query('SELECT * FROM perusahaan LIMIT 1')->fetch() ?: [];
    $visiMisi = (string) ($rowP['visi_misi'] ?? '');
    $vision = 'Menjadi perusahaan yang bergerak di bidang engineering, mechanical, electrical dan civil work yang terpercaya dan terdepan di Indonesia.';
    $visionSub = 'Memberi pelayanan berkualitas di bidang jasa.';
    $mission = [];
    $director = 'Zalta Arman';
    $founded = '2 Februari 2019';

    if (preg_match('/VISI:\s*(.+?)(?:\nSub-visi:|\nMISI:)/s', $visiMisi, $mV)) {
        $vision = trim($mV[1]);
    }
    if (preg_match('/Sub-visi:\s*(.+)/', $visiMisi, $mSV)) {
        $visionSub = trim($mSV[1]);
    }
    if (preg_match('/MISI:\s*(.+?)(?:\nDirektur:|$)/s', $visiMisi, $mM)) {
        foreach (explode("\n", trim($mM[1])) as $line) {
            $clean = preg_replace('/^\d+\.\s*/', '', trim($line));
            if ($clean !== '') $mission[] = $clean;
        }
    }
    if (preg_match('/Direktur:\s*([^|]+)\|\s*Berdiri:\s*(.+)/', $visiMisi, $mDB)) {
        $director = trim($mDB[1]);
        $founded  = trim($mDB[2]);
    }

    $kontakParts = array_map('trim', explode('|', (string) ($rowP['kontak_resmi'] ?? '')));
    $phone = $kontakParts[0] ?? '0812-7676-467';
    $wa    = $kontakParts[1] ?? '628127676467';
    $email = $kontakParts[2] ?? 'cv.kumango.teknik@gmail.com';
    $web   = $kontakParts[3] ?? 'kumangoteknik.com';

    $legalList = [];
    $stmtL = $pdo->query('SELECT * FROM legalitas ORDER BY id_legalitas ASC');
    $defaultLegalMeta = [
        'NIB'     => ['Nomor Induk Berusaha (NIB)', 'Pemerintah RI — Sistem OSS Berbasis Risiko'],
        'akta'    => ['Akta Pendirian & SK Kemenkumham (AHU)', 'Ditjen AHU Kementerian Hukum dan HAM'],
        'SIUP'    => ['SIUP / Perizinan Berusaha', 'Dinas Penanaman Modal & PTSP'],
        'NPWP'    => ['NPWP Perusahaan', 'Direktorat Jenderal Pajak'],
        'lainnya' => ['Dokumen Legalitas', 'Instansi Terkait'],
    ];
    foreach ($stmtL->fetchAll() as $l) {
        $jenis = (string) $l['jenis_dokumen'];
        $meta = $defaultLegalMeta[$jenis] ?? $defaultLegalMeta['lainnya'];
        $pathFile = $l['path_file_pdf'] ?? null;
        $legalList[] = [
            'id'       => (string) $l['id_legalitas'],
            'name'     => $meta[0],
            'number'   => (string) ($l['nomor_dokumen'] ?? ''),
            'issuer'   => $meta[1],
            'fileName' => $pathFile ? basename($pathFile) : null,
            'fileData' => $pathFile,
        ];
    }

    // 2. Teknisi
    $technicians = [];
    foreach ($pdo->query('SELECT * FROM teknisi ORDER BY id_teknisi ASC')->fetchAll() as $t) {
        $bkParts = array_map('trim', explode('|', (string) ($t['bidang_keahlian'] ?? '')));
        $technicians[] = [
            'id'         => (string) $t['id_teknisi'],
            'name'       => (string) $t['nama_teknisi'],
            'role'       => $bkParts[0] ?? 'Teknisi',
            'field'      => $bkParts[1] ?? 'Engineering',
            'competence' => (string) ($t['kualifikasi'] ?? ''),
        ];
    }

    // 3. Sertifikasi
    $certificates = [];
    foreach ($pdo->query('SELECT * FROM sertifikasi ORDER BY id_sertifikasi ASC')->fetchAll() as $s) {
        $metaParts = array_map('trim', explode('|', (string) ($s['gambar_sertifikat'] ?? '')));
        $certificates[] = [
            'id'     => (string) $s['id_sertifikasi'],
            'title'  => (string) $s['nama_sertifikasi'],
            'type'   => (string) $s['jenis_sertifikasi'],
            'holder' => $metaParts[0] ?? 'CV. Kumango Teknik',
            'issuer' => $metaParts[1] ?? 'Lembaga Sertifikasi',
            'year'   => $metaParts[2] ?? '—',
            'note'   => $metaParts[3] ?? '',
        ];
    }

    // 4. Portofolio
    $projects = [];
    foreach ($pdo->query('SELECT * FROM portofolio ORDER BY id_portofolio ASC')->fetchAll() as $pf) {
        $locParts = array_map('trim', explode('|', (string) ($pf['lokasi'] ?? '')));
        $photos = json_decode((string) ($pf['daftar_foto'] ?? '[]'), true);
        if (!is_array($photos)) $photos = [];
        $projects[] = [
            'id'          => (string) $pf['id_portofolio'],
            'title'       => (string) $pf['judul_proyek'],
            'category'    => mapCatFromDb((string) $pf['kategori_bidang']),
            'client'      => (string) ($pf['nama_klien'] ?? ''),
            'location'    => $locParts[0] ?? 'Pekanbaru',
            'year'        => $locParts[1] ?? '—',
            'description' => (string) ($pf['deskripsi_hasil'] ?? ''),
            'photos'      => $photos,
        ];
    }

    // 5. Barang (Produk)
    $products = [];
    foreach ($pdo->query('SELECT * FROM barang ORDER BY id_barang ASC')->fetchAll() as $b) {
        $rawSpec = (string) ($b['spesifikasi_teknik'] ?? '');
        $icon = 'gear';
        if (preg_match('/\[icon:([a-z0-9_-]+)\]/i', $rawSpec, $mI)) {
            $icon = $mI[1];
            $rawSpec = trim(str_replace($mI[0], '', $rawSpec));
        }
        $specParts = explode("\n---\n", $rawSpec, 2);
        $products[] = [
            'id'          => (string) $b['id_barang'],
            'sku'         => (string) $b['kode_barang'],
            'name'        => (string) $b['nama_produk'],
            'category'    => (string) ($b['kategori'] ?? 'Umum'),
            'price'       => (int) $b['harga'],
            'stock'       => (int) $b['jumlah_stok'],
            'spec'        => trim($specParts[0] ?? ''),
            'description' => trim($specParts[1] ?? ($specParts[0] ?? '')),
            'icon'        => $icon,
            'photo'       => $b['foto_produk'] ?: null,
        ];
    }

    // 6. Jasa
    $subServices = [];
    foreach ($pdo->query('SELECT * FROM jasa ORDER BY id_jasa ASC')->fetchAll() as $j) {
        $estParts = array_map('trim', explode('|', (string) ($j['informasi_estimasi'] ?? ''), 2));
        $subServices[] = [
            'id'          => (string) $j['id_jasa'],
            'category'    => mapCatFromDb((string) $j['kategori_bidang']),
            'name'        => (string) $j['nama_layanan'],
            'estimate'    => $estParts[0] ?? 'Sesuai hasil survei',
            'description' => $estParts[1] ?? ($estParts[0] ?? ''),
        ];
    }

    // 7. Pengguna (Admin & Pembeli)
    $admin = ['email' => 'admin@kumangoteknik.com', 'password' => 'Admin2026', 'name' => 'Administrator'];
    $users = [];
    foreach ($pdo->query('SELECT * FROM pengguna ORDER BY id_pengguna ASC')->fetchAll() as $u) {
        if ($u['role'] === 'admin') {
            $admin = [
                'email'    => (string) $u['email'],
                'password' => (string) $u['hash_password'],
                'name'     => (string) $u['nama_lengkap'],
            ];
        } else {
            $users[] = [
                'id'          => (string) $u['id_pengguna'],
                'name'        => (string) $u['nama_lengkap'],
                'email'       => (string) $u['email'],
                'phone'       => (string) ($u['nomor_telepon'] ?? ''),
                'address'     => (string) ($u['alamat'] ?? ''),
                'password'    => (string) $u['hash_password'],
                'photo'       => $u['path_foto'] ?: null,
                'status'      => $u['status_akun'] === 'nonaktif' ? 'Suspend' : 'Aktif',
                'createdAt'   => date('c', strtotime((string) $u['tanggal_registrasi'])),
                'failed'      => (int) $u['jumlah_gagal_login'],
                'lockedUntil' => !empty($u['batas_kunci_sampai']) ? strtotime((string) $u['batas_kunci_sampai']) * 1000 : null,
            ];
        }
    }

    // 8. Keranjang
    $carts = [];
    foreach ($pdo->query('SELECT * FROM keranjang')->fetchAll() as $kr) {
        $items = json_decode((string) ($kr['daftar_item'] ?? '[]'), true);
        if (is_array($items) && count($items) > 0) {
            $carts[(string) $kr['id_pengguna']] = $items;
        }
    }

    // 9 & 10. Pesanan + Pembayaran
    $payByOrder = [];
    foreach ($pdo->query('SELECT * FROM pembayaran')->fetchAll() as $pb) {
        $payByOrder[(string) $pb['id_pesanan']] = $pb;
    }

    $statusOrderFromDb = [
        'menunggu_pembayaran' => 'Menunggu Pembayaran',
        'dibayar'             => 'Lunas / Diproses',
        'diproses'            => 'Lunas / Diproses',
        'dikirim'             => 'Dikirim',
        'selesai'             => 'Selesai',
        'dibatalkan'          => 'Dibatalkan',
        'refund'              => 'Pengajuan Refund / Komplain',
    ];

    $orders = [];
    foreach ($pdo->query('SELECT * FROM pesanan ORDER BY tanggal_pesanan DESC')->fetchAll() as $o) {
        $oid = (string) $o['id_pesanan'];
        $pb = $payByOrder[$oid] ?? [];
        $items = json_decode((string) ($o['daftar_item'] ?? '[]'), true) ?: [];
        $st = $statusOrderFromDb[(string) $o['status_pesanan']] ?? 'Menunggu Pembayaran';
        if (($pb['status_pembayaran'] ?? '') === 'refund') {
            $st = 'Dana Dikembalikan (Refunded)';
        }
        $orders[] = [
            'id'           => $oid,
            'invoice'      => (string) $o['nomor_invoice'],
            'userId'       => (string) $o['id_pengguna'],
            'items'        => $items,
            'shipping'     => 50000,
            'total'        => (int) $o['total_tagihan'],
            'address'      => (string) $o['alamat_pengiriman'],
            'recipient'    => 'Pelanggan Kumango Teknik',
            'phone'        => '08127676467',
            'channel'      => (string) ($o['kanal_pembayaran'] ?? 'Virtual Account'),
            'payCode'      => (string) ($pb['kode_bayar'] ?? ''),
            'status'       => $st,
            'createdAt'    => date('c', strtotime((string) $o['tanggal_pesanan'])),
            'expiresAt'    => !empty($o['batas_bayar']) ? date('c', strtotime((string) $o['batas_bayar'])) : date('c', strtotime('+1 day')),
            'paidAt'       => !empty($o['tanggal_lunas']) ? date('c', strtotime((string) $o['tanggal_lunas'])) : null,
            'courier'      => $o['ekspedisi'] ?: null,
            'resi'         => $o['nomor_resi'] ?: null,
            'refundReason' => $o['alasan_refund'] ?: null,
            'refundProof'  => $pb['path_bukti_refund'] ?? null,
            'receipt'      => $pb['nomor_kuitansi'] ?? null,
            'log'          => [['at' => date('c', strtotime((string) $o['tanggal_pesanan'])), 'text' => 'Pesanan tercatat di database MySQL.']],
        ];
    }

    // 11. Pengajuan Jasa
    $consultStatusFromDb = [
        'menunggu'   => 'Menunggu Peninjauan Administrator',
        'diproses'   => 'Jadwal Survei Dikonfirmasi',
        'diterima'   => 'Survei Disetujui / RAB Diterbitkan',
        'selesai'    => 'Selesai',
        'ditolak'    => 'Ditolak',
        'dibatalkan' => 'Ditolak',
    ];
    $consultations = [];
    foreach ($pdo->query('SELECT * FROM pengajuan_jasa ORDER BY tanggal_pengajuan DESC')->fetchAll() as $pj) {
        $team = json_decode((string) ($pj['tim_teknisi'] ?? '[]'), true) ?: [];
        $consultations[] = [
            'id'           => (string) $pj['id_pengajuan'],
            'code'         => (string) $pj['id_pengajuan'],
            'userId'       => (string) $pj['id_pengguna'],
            'category'     => mapCatFromDb((string) $pj['kategori_bidang']),
            'scale'        => ucfirst((string) $pj['skala_proyek']),
            'spec'         => (string) ($pj['deskripsi_teknis'] ?? ''),
            'location'     => 'Pekanbaru, Riau',
            'attachment'   => !empty($pj['path_berkas']) ? ['name' => basename((string) $pj['path_berkas']), 'size' => 1024] : null,
            'surveyDate'   => (string) ($pj['jadwal_survei'] ?? date('Y-m-d')),
            'status'       => $consultStatusFromDb[(string) $pj['status_pengajuan']] ?? 'Menunggu Peninjauan Administrator',
            'createdAt'    => date('c', strtotime((string) $pj['tanggal_pengajuan'])),
            'team'         => $team,
            'rab'          => !empty($pj['path_rab']) ? ['name' => basename((string) $pj['path_rab']), 'data' => (string) $pj['path_rab']] : null,
            'rejectReason' => $pj['alasan_penolakan'] ?: null,
            'log'          => [['at' => date('c', strtotime((string) $pj['tanggal_pengajuan'])), 'text' => 'Pengajuan jasa tercatat di database MySQL.']],
        ];
    }

    echo json_encode([
        'version'       => 3,
        'company'       => [
            'name'      => (string) ($rowP['nama_perusahaan'] ?? 'CV. Kumango Teknik'),
            'history'   => (string) ($rowP['sejarah'] ?? ''),
            'vision'    => $vision,
            'visionSub' => $visionSub,
            'mission'   => $mission,
            'address'   => (string) ($rowP['alamat_kantor'] ?? ''),
            'phone'     => $phone,
            'wa'        => $wa,
            'email'     => $email,
            'web'       => $web,
            'director'  => $director,
            'founded'   => $founded,
            'legal'     => $legalList,
        ],
        'technicians'   => $technicians,
        'certificates'  => $certificates,
        'projects'      => $projects,
        'products'      => $products,
        'subServices'   => $subServices,
        'users'         => $users,
        'orders'        => $orders,
        'consultations' => $consultations,
        'notices'       => [],
        'carts'         => $carts,
        'admin'         => $admin,
        'gatewayDown'   => false,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Payload JSON tidak valid.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $pdo->beginTransaction();
    try {
        // 1. Perusahaan & Legalitas
        $c = $data['company'] ?? [];
        $misiLines = [];
        foreach (($c['mission'] ?? []) as $idx => $mText) {
            $misiLines[] = ($idx + 1) . '. ' . $mText;
        }
        $visiMisiText = "VISI:\n" . ($c['vision'] ?? '')
            . "\nSub-visi: " . ($c['visionSub'] ?? '')
            . "\n\nMISI:\n" . implode("\n", $misiLines)
            . "\n\nDirektur: " . ($c['director'] ?? 'Zalta Arman') . " | Berdiri: " . ($c['founded'] ?? '2 Februari 2019');

        $kontakResmi = mb_substr(
            ($c['phone'] ?? '0812-7676-467') . ' | ' .
            ($c['wa'] ?? '628127676467') . ' | ' .
            ($c['email'] ?? 'cv.kumango.teknik@gmail.com') . ' | ' .
            ($c['web'] ?? 'kumangoteknik.com'),
            0, 100
        );

        $pdo->exec('DELETE FROM legalitas');
        $pdo->exec('DELETE FROM perusahaan');

        $stmtP = $pdo->prepare(
            'INSERT INTO perusahaan (id_perusahaan, nama_perusahaan, visi_misi, sejarah, alamat_kantor, kontak_resmi)
             VALUES (:id, :nama, :vm, :sej, :alm, :ktk)'
        );
        $stmtP->execute([
            ':id'   => 'PRS-001',
            ':nama' => mb_substr((string) ($c['name'] ?? 'CV. Kumango Teknik'), 0, 100),
            ':vm'   => $visiMisiText,
            ':sej'  => (string) ($c['history'] ?? ''),
            ':alm'  => mb_substr((string) ($c['address'] ?? ''), 0, 255),
            ':ktk'  => $kontakResmi,
        ]);

        $stmtL = $pdo->prepare(
            'INSERT INTO legalitas (id_legalitas, id_perusahaan, jenis_dokumen, nomor_dokumen, path_file_pdf)
             VALUES (:id, :pid, :jenis, :nomor, :path)'
        );
        foreach (($c['legal'] ?? []) as $i => $l) {
            $lName = strtolower((string) ($l['name'] ?? ''));
            $jenis = str_contains($lName, 'nib') ? 'NIB'
                : (str_contains($lName, 'akta') ? 'akta'
                : (str_contains($lName, 'siup') ? 'SIUP'
                : (str_contains($lName, 'npwp') ? 'NPWP' : 'lainnya')));
            $fData = $l['fileData'] ?? null;
            $pathVal = (is_string($fData) && !str_starts_with($fData, 'data:')) ? mb_substr($fData, 0, 255) : null;
            $stmtL->execute([
                ':id'    => sprintf('LGL-%03d', $i + 1),
                ':pid'   => 'PRS-001',
                ':jenis' => $jenis,
                ':nomor' => mb_substr((string) ($l['number'] ?? ''), 0, 50),
                ':path'  => $pathVal,
            ]);
        }

        // 2. Sertifikasi
        $pdo->exec('DELETE FROM sertifikasi');
        $stmtS = $pdo->prepare(
            'INSERT INTO sertifikasi (id_sertifikasi, id_perusahaan, nama_sertifikasi, jenis_sertifikasi, gambar_sertifikat)
             VALUES (:id, :pid, :nama, :jenis, :img)'
        );
        foreach (($data['certificates'] ?? []) as $i => $s) {
            $tStr = strtoupper((string) ($s['type'] ?? ''));
            $jSert = str_contains($tStr, 'ISO') ? 'ISO'
                : (str_contains($tStr, 'SKT') || str_contains($tStr, 'BNSP') ? 'SKT'
                : (str_contains($tStr, 'SKA') ? 'SKA' : 'lainnya'));
            $meta = mb_substr(
                ($s['holder'] ?? '') . ' | ' . ($s['issuer'] ?? '') . ' | ' . ($s['year'] ?? '—') . ' | ' . ($s['note'] ?? ''),
                0, 255
            );
            $stmtS->execute([
                ':id'    => sprintf('SRT-%03d', $i + 1),
                ':pid'   => 'PRS-001',
                ':nama'  => mb_substr((string) ($s['title'] ?? ''), 0, 100),
                ':jenis' => $jSert,
                ':img'   => $meta,
            ]);
        }

        // 3. Teknisi
        $pdo->exec('DELETE FROM teknisi');
        $techIdMap = [];
        $stmtT = $pdo->prepare(
            'INSERT INTO teknisi (id_teknisi, id_perusahaan, nama_teknisi, bidang_keahlian, kualifikasi, status_ketersediaan)
             VALUES (:id, :pid, :nama, :bidang, :kual, :status)'
        );
        foreach (($data['technicians'] ?? []) as $i => $t) {
            $tid = sprintf('TKN-%03d', $i + 1);
            $techIdMap[(string) ($t['id'] ?? $tid)] = $tid;
            $stmtT->execute([
                ':id'     => $tid,
                ':pid'    => 'PRS-001',
                ':nama'   => mb_substr((string) ($t['name'] ?? ''), 0, 100),
                ':bidang' => mb_substr(($t['role'] ?? '') . ' | ' . ($t['field'] ?? 'Engineering'), 0, 100),
                ':kual'   => (string) ($t['competence'] ?? ''),
                ':status' => 'tersedia',
            ]);
        }

        // 4. Portofolio
        $pdo->exec('DELETE FROM portofolio');
        $stmtPf = $pdo->prepare(
            'INSERT INTO portofolio (id_portofolio, id_perusahaan, judul_proyek, kategori_bidang, nama_klien, lokasi, deskripsi_hasil, daftar_foto)
             VALUES (:id, :pid, :judul, :kat, :klien, :lok, :desk, :fotos)'
        );
        foreach (($data['projects'] ?? []) as $i => $pf) {
            $stmtPf->execute([
                ':id'    => sprintf('PRT-%03d', $i + 1),
                ':pid'   => 'PRS-001',
                ':judul' => mb_substr((string) ($pf['title'] ?? ''), 0, 150),
                ':kat'   => mapCatToDb((string) ($pf['category'] ?? 'Engineering')),
                ':klien' => mb_substr((string) ($pf['client'] ?? ''), 0, 100),
                ':lok'   => mb_substr(($pf['location'] ?? 'Pekanbaru') . ' | ' . ($pf['year'] ?? '—'), 0, 150),
                ':desk'  => (string) ($pf['description'] ?? ''),
                ':fotos' => json_encode($pf['photos'] ?? [], JSON_UNESCAPED_UNICODE),
            ]);
        }

        // 5. Barang
        $pdo->exec('DELETE FROM barang');
        $prodIdMap = [];
        $stmtB = $pdo->prepare(
            'INSERT INTO barang (id_barang, kode_barang, nama_produk, kategori, harga, jumlah_stok, spesifikasi_teknik, status_stok, foto_produk)
             VALUES (:id, :kode, :nama, :kat, :harga, :stok, :spec, :status, :foto)'
        );
        foreach (($data['products'] ?? []) as $i => $p) {
            $bid = sprintf('BRG-%03d', $i + 1);
            $prodIdMap[(string) ($p['id'] ?? $bid)] = $bid;
            $stok = (int) ($p['stock'] ?? 0);
            $fotoVal = $p['photo'] ?? null;
            if (is_string($fotoVal) && str_starts_with($fotoVal, 'data:')) $fotoVal = null;
            $stmtB->execute([
                ':id'     => $bid,
                ':kode'   => mb_substr((string) ($p['sku'] ?? $bid), 0, 30),
                ':nama'   => mb_substr((string) ($p['name'] ?? ''), 0, 150),
                ':kat'    => mb_substr((string) ($p['category'] ?? ''), 0, 50),
                ':harga'  => (int) ($p['price'] ?? 0),
                ':stok'   => $stok,
                ':spec'   => ($p['spec'] ?? '') . "\n---\n" . ($p['description'] ?? '') . "\n[icon:" . ($p['icon'] ?? 'gear') . "]",
                ':status' => $stok > 0 ? 'tersedia' : 'habis',
                ':foto'   => is_string($fotoVal) ? mb_substr($fotoVal, 0, 255) : null,
            ]);
        }

        // 6. Jasa
        $pdo->exec('DELETE FROM pengajuan_jasa');
        $pdo->exec('DELETE FROM jasa');
        $jasaByCat = [];
        $firstJasaId = 'JSA-001';
        $stmtJ = $pdo->prepare(
            'INSERT INTO jasa (id_jasa, kategori_bidang, nama_layanan, informasi_estimasi)
             VALUES (:id, :kat, :nama, :est)'
        );
        foreach (($data['subServices'] ?? []) as $i => $srv) {
            $jid = sprintf('JSA-%03d', $i + 1);
            $dbCat = mapCatToDb((string) ($srv['category'] ?? 'Engineering'));
            if (!isset($jasaByCat[$dbCat])) $jasaByCat[$dbCat] = $jid;
            if ($i === 0) $firstJasaId = $jid;
            $stmtJ->execute([
                ':id'   => $jid,
                ':kat'  => $dbCat,
                ':nama' => mb_substr((string) ($srv['name'] ?? ''), 0, 150),
                ':est'  => mb_substr(($srv['estimate'] ?? '') . ' | ' . ($srv['description'] ?? ''), 0, 255),
            ]);
        }

        // 7. Pengguna (Admin & Pembeli)
        $pdo->exec('DELETE FROM pembayaran');
        $pdo->exec('DELETE FROM pesanan');
        $pdo->exec('DELETE FROM keranjang');
        $pdo->exec('DELETE FROM pengguna');

        $userIdMap = [];
        $stmtU = $pdo->prepare(
            'INSERT INTO pengguna (id_pengguna, nama_lengkap, email, nomor_telepon, alamat, hash_password, role, status_akun, path_foto, jumlah_gagal_login, batas_kunci_sampai, tanggal_registrasi)
             VALUES (:id, :nama, :email, :telp, :alamat, :pass, :role, :status, :foto, :gagal, :kunci, :reg)'
        );

        $adm = $data['admin'] ?? [];
        $stmtU->execute([
            ':id'     => 'USR-001',
            ':nama'   => mb_substr((string) ($adm['name'] ?? 'Administrator'), 0, 100),
            ':email'  => mb_substr((string) ($adm['email'] ?? 'admin@kumangoteknik.com'), 0, 100),
            ':telp'   => '0812-7676-467',
            ':alamat' => 'Jl. Ketitiran Blok D24, Pekanbaru, Riau',
            ':pass'   => (string) ($adm['password'] ?? 'Admin2026'),
            ':role'   => 'admin',
            ':status' => 'aktif',
            ':foto'   => null,
            ':gagal'  => 0,
            ':kunci'  => null,
            ':reg'    => '2026-01-10 08:00:00',
        ]);

        foreach (($data['users'] ?? []) as $i => $u) {
            $uid = sprintf('USR-%03d', $i + 2);
            $userIdMap[(string) ($u['id'] ?? $uid)] = $uid;
            $fotoU = $u['photo'] ?? null;
            if (is_string($fotoU) && str_starts_with($fotoU, 'data:')) $fotoU = null;
            $stmtU->execute([
                ':id'     => $uid,
                ':nama'   => mb_substr((string) ($u['name'] ?? 'Pelanggan'), 0, 100),
                ':email'  => mb_substr((string) ($u['email'] ?? "user{$i}@demo.id"), 0, 100),
                ':telp'   => mb_substr((string) ($u['phone'] ?? ''), 0, 20),
                ':alamat' => mb_substr((string) ($u['address'] ?? ''), 0, 255),
                ':pass'   => (string) ($u['password'] ?? 'Demo1234'),
                ':role'   => 'pembeli',
                ':status' => ($u['status'] ?? 'Aktif') === 'Suspend' ? 'nonaktif' : 'aktif',
                ':foto'   => is_string($fotoU) ? mb_substr($fotoU, 0, 255) : null,
                ':gagal'  => (int) ($u['failed'] ?? 0),
                ':kunci'  => !empty($u['lockedUntil']) ? date('Y-m-d H:i:s', (int) ($u['lockedUntil'] / 1000)) : null,
                ':reg'    => date('Y-m-d H:i:s', strtotime((string) ($u['createdAt'] ?? 'now'))),
            ]);
        }

        // 8. Keranjang
        $priceMap = [];
        foreach (($data['products'] ?? []) as $p) {
            $priceMap[(string) ($p['id'] ?? '')] = (int) ($p['price'] ?? 0);
        }
        $stmtKr = $pdo->prepare(
            'INSERT INTO keranjang (id_keranjang, id_pengguna, subtotal, total_belanja, daftar_item)
             VALUES (:id, :uid, :sub, :tot, :items)'
        );
        $krIdx = 1;
        foreach (($data['carts'] ?? []) as $rawUid => $cItems) {
            if (!is_array($cItems) || count($cItems) === 0) continue;
            $mappedUid = $userIdMap[(string) $rawUid] ?? 'USR-002';
            $sub = 0;
            foreach ($cItems as $ci) {
                $sub += ($priceMap[(string) ($ci['productId'] ?? '')] ?? 0) * (int) ($ci['qty'] ?? 1);
            }
            $stmtKr->execute([
                ':id'    => sprintf('KRJ-%03d', $krIdx++),
                ':uid'   => $mappedUid,
                ':sub'   => $sub,
                ':tot'   => $sub + 50000,
                ':items' => json_encode($cItems, JSON_UNESCAPED_UNICODE),
            ]);
        }

        // 9 & 10. Pesanan & Pembayaran
        $statusOrderToDb = [
            'Menunggu Pembayaran'           => 'menunggu_pembayaran',
            'Lunas / Diproses'              => 'diproses',
            'Dikirim'                       => 'dikirim',
            'Selesai'                       => 'selesai',
            'Pengajuan Refund / Komplain'   => 'refund',
            'Dana Dikembalikan (Refunded)'  => 'refund',
            'Dibatalkan'                    => 'dibatalkan',
        ];
        $stmtOrd = $pdo->prepare(
            'INSERT INTO pesanan (id_pesanan, id_pengguna, nomor_invoice, alamat_pengiriman, kanal_pembayaran, total_tagihan, ekspedisi, nomor_resi, status_pesanan, alasan_refund, tanggal_pesanan, batas_bayar, tanggal_lunas, daftar_item)
             VALUES (:id, :uid, :inv, :alm, :kanal, :tot, :eks, :resi, :status, :refund, :created, :expires, :paid, :items)'
        );
        $stmtPay = $pdo->prepare(
            'INSERT INTO pembayaran (id_pembayaran, id_pesanan, nomor_invoice, kode_bayar, nominal_tagihan, status_pembayaran, batas_kedaluwarsa, nomor_kuitansi, path_bukti_refund)
             VALUES (:id, :oid, :inv, :kode, :nom, :status, :exp, :kwt, :bukti)'
        );

        foreach (($data['orders'] ?? []) as $i => $o) {
            $oid = sprintf('PSN-%03d', $i + 1);
            $mappedUid = $userIdMap[(string) ($o['userId'] ?? '')] ?? 'USR-002';
            $stRaw = (string) ($o['status'] ?? 'Menunggu Pembayaran');
            $stOrd = $statusOrderToDb[$stRaw] ?? 'menunggu_pembayaran';
            $stPay = match ($stRaw) {
                'Lunas / Diproses', 'Dikirim', 'Selesai' => 'berhasil',
                'Dana Dikembalikan (Refunded)'           => 'refund',
                'Dibatalkan'                             => 'kedaluwarsa',
                default                                  => 'menunggu',
            };
            $inv = mb_substr((string) ($o['invoice'] ?? $oid), 0, 20);
            $expDt = date('Y-m-d H:i:s', strtotime((string) ($o['expiresAt'] ?? '+1 day')));

            $stmtOrd->execute([
                ':id'      => $oid,
                ':uid'     => $mappedUid,
                ':inv'     => $inv,
                ':alm'     => mb_substr((string) ($o['address'] ?? ''), 0, 255),
                ':kanal'   => mb_substr((string) ($o['channel'] ?? ''), 0, 30),
                ':tot'     => (int) ($o['total'] ?? 0),
                ':eks'     => !empty($o['courier']) ? mb_substr((string) $o['courier'], 0, 30) : null,
                ':resi'    => !empty($o['resi']) ? mb_substr((string) $o['resi'], 0, 40) : null,
                ':status'  => $stOrd,
                ':refund'  => $o['refundReason'] ?? null,
                ':created' => date('Y-m-d H:i:s', strtotime((string) ($o['createdAt'] ?? 'now'))),
                ':expires' => $expDt,
                ':paid'    => !empty($o['paidAt']) ? date('Y-m-d H:i:s', strtotime((string) $o['paidAt'])) : null,
                ':items'   => json_encode($o['items'] ?? [], JSON_UNESCAPED_UNICODE),
            ]);

            $buktiRef = $o['refundProof'] ?? null;
            if (is_string($buktiRef) && str_starts_with($buktiRef, 'data:')) $buktiRef = null;
            $stmtPay->execute([
                ':id'     => sprintf('PBY-%03d', $i + 1),
                ':oid'    => $oid,
                ':inv'    => $inv,
                ':kode'   => mb_substr((string) ($o['payCode'] ?? ''), 0, 40),
                ':nom'    => (int) ($o['total'] ?? 0),
                ':status' => $stPay,
                ':exp'    => $expDt,
                ':kwt'    => !empty($o['receipt']) ? mb_substr((string) $o['receipt'], 0, 30) : null,
                ':bukti'  => is_string($buktiRef) ? mb_substr($buktiRef, 0, 255) : null,
            ]);
        }

        // 11. Pengajuan Jasa
        $consultStatusToDb = [
            'Menunggu Peninjauan Administrator' => 'menunggu',
            'Jadwal Survei Dikonfirmasi'        => 'diproses',
            'Penyesuaian Jadwal'                => 'diproses',
            'Survei Disetujui / RAB Diterbitkan'=> 'diterima',
            'Selesai'                           => 'selesai',
            'Ditolak'                           => 'ditolak',
        ];
        $stmtPj = $pdo->prepare(
            'INSERT INTO pengajuan_jasa (id_pengajuan, id_pengguna, id_jasa, kategori_bidang, skala_proyek, deskripsi_teknis, path_berkas, jadwal_survei, path_rab, status_pengajuan, alasan_penolakan, tanggal_pengajuan, tim_teknisi)
             VALUES (:id, :uid, :jid, :kat, :skala, :desk, :berkas, :survei, :rab, :status, :tolak, :created, :tim)'
        );
        foreach (($data['consultations'] ?? []) as $i => $j) {
            $mappedUid = $userIdMap[(string) ($j['userId'] ?? '')] ?? 'USR-002';
            $dbCat = mapCatToDb((string) ($j['category'] ?? 'Engineering'));
            $jid = $jasaByCat[$dbCat] ?? $firstJasaId;
            $skalaRaw = strtolower((string) ($j['scale'] ?? ''));
            $skala = str_contains($skalaRaw, 'rumah') ? 'rumah'
                : (str_contains($skalaRaw, 'gedung') ? 'gedung'
                : (str_contains($skalaRaw, 'perusahaan') || str_contains($skalaRaw, 'pabrik') ? 'perusahaan' : 'lainnya'));
            $mappedTeam = [];
            foreach (($j['team'] ?? []) as $rawTid) {
                $mappedTeam[] = $techIdMap[(string) $rawTid] ?? (string) $rawTid;
            }
            $rabVal = $j['rab']['data'] ?? ($j['rab']['name'] ?? null);
            if (is_string($rabVal) && str_starts_with($rabVal, 'data:')) $rabVal = $j['rab']['name'] ?? null;

            $stmtPj->execute([
                ':id'      => sprintf('PGJ-%03d', $i + 1),
                ':uid'     => $mappedUid,
                ':jid'     => $jid,
                ':kat'     => $dbCat,
                ':skala'   => $skala,
                ':desk'    => ($j['spec'] ?? '') . (!empty($j['location']) ? "\nLokasi: " . $j['location'] : ''),
                ':berkas'  => isset($j['attachment']['name']) ? mb_substr((string) $j['attachment']['name'], 0, 255) : null,
                ':survei'  => date('Y-m-d', strtotime((string) ($j['confirmedDate'] ?? $j['surveyDate'] ?? 'now'))),
                ':rab'     => is_string($rabVal) ? mb_substr($rabVal, 0, 255) : null,
                ':status'  => $consultStatusToDb[(string) ($j['status'] ?? '')] ?? 'menunggu',
                ':tolak'   => $j['rejectReason'] ?? null,
                ':created' => date('Y-m-d H:i:s', strtotime((string) ($j['createdAt'] ?? 'now'))),
                ':tim'     => json_encode($mappedTeam, JSON_UNESCAPED_UNICODE),
            ]);
        }

        $pdo->commit();
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
    } catch (Throwable $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

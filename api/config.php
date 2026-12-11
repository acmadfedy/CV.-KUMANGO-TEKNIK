<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

const DB_HOST = '127.0.0.1';
const DB_NAME = 'db_kumango_teknik';
const DB_USER = 'root';
const DB_PASS = '';

// Pastikan folder uploads beserta subfolder tersedia
$uploadRoot = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads';
foreach (['profil', 'portofolio', 'legalitas', 'produk', 'rab', 'refund', 'berkas_jasa'] as $sub) {
    $dir = $uploadRoot . DIRECTORY_SEPARATOR . $sub;
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
}

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'ok'    => false,
        'error' => 'Koneksi database MySQL gagal: ' . $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Metode harus POST.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$allowedFolders = ['profil', 'portofolio', 'legalitas', 'produk', 'rab', 'refund', 'berkas_jasa'];
$allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

$folder = 'portofolio';
$dataUrl = '';
$origName = 'file';

if (!empty($_FILES['file'])) {
    $folder = in_array($_POST['folder'] ?? '', $allowedFolders, true) ? (string) $_POST['folder'] : 'portofolio';
    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Gagal mengunggah berkas.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $ext = strtolower(pathinfo((string) $file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExt, true)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Format file tidak didukung (hanya JPG, PNG, WEBP, PDF).'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $safeName = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $relPath = 'uploads/' . $folder . '/' . $safeName;
    $absPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relPath);
    if (!move_uploaded_file((string) $file['tmp_name'], $absPath)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Gagal menyimpan berkas ke folder uploads.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode(['ok' => true, 'path' => $relPath], JSON_UNESCAPED_UNICODE);
    exit;
}

// Mode JSON Data URL (dari kompresi canvas / FileReader frontend)
$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body) || empty($body['dataUrl'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Data berkas kosong.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$folder = in_array($body['folder'] ?? '', $allowedFolders, true) ? (string) $body['folder'] : 'portofolio';
$dataUrl = (string) $body['dataUrl'];
$origName = (string) ($body['filename'] ?? '');

if (!preg_match('/^data:([a-zA-Z0-9\/\-\+\.]+);base64,(.+)$/', $dataUrl, $m)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Format Data URL tidak valid.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$mime = strtolower($m[1]);
$binary = base64_decode($m[2], true);
if ($binary === false) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Decode base64 gagal.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$extMap = [
    'image/jpeg'      => 'jpg',
    'image/jpg'       => 'jpg',
    'image/png'       => 'png',
    'image/webp'      => 'webp',
    'application/pdf' => 'pdf',
];
$ext = $extMap[$mime] ?? strtolower(pathinfo($origName, PATHINFO_EXTENSION));
if (!in_array($ext, $allowedExt, true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Tipe file tidak diizinkan.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$safeName = date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
$relPath = 'uploads/' . $folder . '/' . $safeName;
$absPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relPath);

if (file_put_contents($absPath, $binary) === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Gagal menulis berkas ke disk.'], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode(['ok' => true, 'path' => $relPath], JSON_UNESCAPED_UNICODE);

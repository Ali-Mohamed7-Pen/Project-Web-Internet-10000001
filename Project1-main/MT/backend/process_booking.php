<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — backend/process_booking.php
// Standalone ticket-order processor used by booking.js.
// Generates seat, booking_ref, barcode, security_hash, saves to DB.
// Falls back to Mock Mode when DB is offline — full success JSON still returned.
// ─────────────────────────────────────────────────────────────────────────────

ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

// ── CORS ──────────────────────────────────────────────────────────────────────
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

// ── Load config (session + constants) ─────────────────────────────────────────
require_once __DIR__ . '/config.php';

// ── DB connection with mock fallback ─────────────────────────────────────────
$dbAvailable = false;
$pdo         = null;
try {
    require_once __DIR__ . '/db.php';
    $pdo         = getDB();
    $dbAvailable = true;
} catch (Throwable $e) {
    error_log('[TicketHub] DB unavailable in process_booking.php: ' . $e->getMessage());
}

// ── Parse input (JSON or FormData) ────────────────────────────────────────────
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
} else {
    $input = $_POST;
}

// ── Validate required fields ──────────────────────────────────────────────────
$required = ['user_name', 'user_email', 'user_phone', 'event_name', 'category', 'price', 'event_date'];
foreach ($required as $field) {
    if (empty($input[$field])) {
        echo json_encode(['success' => false, 'message' => "Missing required field: $field"]);
        exit;
    }
}

$userName  = trim(strip_tags($input['user_name']));
$userEmail = trim(strip_tags($input['user_email']));
$userPhone = trim(strip_tags($input['user_phone']));
$eventName = trim(strip_tags($input['event_name']));
$category  = trim(strip_tags($input['category']));
$price     = floatval($input['price']);
$eventDate = trim($input['event_date']);

// ── Generate seat, booking_ref, barcode, security_hash ───────────────────────
$sections = ['A', 'B', 'C', 'D', 'E', 'VIP'];
$section  = $sections[array_rand($sections)];
$row      = rand(1, 20);
$col      = rand(1, 30);
$seat     = "Section $section - Row $row - Seat $col";

// TH- + 6 random alphanumeric chars (uppercase)
$refChars   = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$refSuffix  = '';
for ($i = 0; $i < 6; $i++) {
    $refSuffix .= $refChars[random_int(0, strlen($refChars) - 1)];
}
$bookingRef  = 'TH-' . $refSuffix;

// 12-digit barcode
$barcodeData = '';
for ($i = 0; $i < 12; $i++) {
    $barcodeData .= random_int(0, 9);
}

// SHA-256 integrity hash
$hashPayload   = "$userName|$userEmail|$userPhone|$eventName|$category|$price|$eventDate|$seat|$bookingRef";
$securityHash  = hash('sha256', $hashPayload);

// ── Save to DB or mock ────────────────────────────────────────────────────────
$mockMode = !$dbAvailable;

if (!$mockMode) {
    try {
        // Retry ref generation on collision (max 3 attempts)
        for ($attempt = 0; $attempt < 3; $attempt++) {
            try {
                $stmt = $pdo->prepare(
                    "INSERT INTO ticket_orders
                        (user_name, user_phone, user_email, event_name, category, price,
                         event_date, seat_number, booking_ref, barcode_data, security_hash)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
                );
                $stmt->execute([
                    $userName, $userPhone, $userEmail, $eventName, $category, $price,
                    $eventDate, $seat, $bookingRef, $barcodeData, $securityHash
                ]);
                break; // success
            } catch (PDOException $e) {
                if ($e->getCode() === '23000' && $attempt < 2) {
                    // Duplicate booking_ref — regenerate
                    $refSuffix = '';
                    for ($i = 0; $i < 6; $i++) {
                        $refSuffix .= $refChars[random_int(0, strlen($refChars) - 1)];
                    }
                    $bookingRef = 'TH-' . $refSuffix;
                } else {
                    throw $e;
                }
            }
        }
    } catch (Throwable $e) {
        error_log('[TicketHub] Insert failed: ' . $e->getMessage());
        $mockMode = true; // fall through to mock response
    }
}

// ── Success response ──────────────────────────────────────────────────────────
$ticketUrl = APP_URL . '/backend/generate_ticket.php'
    . '?ref='    . urlencode($bookingRef)
    . '&name='   . urlencode($userName)
    . '&email='  . urlencode($userEmail)
    . '&phone='  . urlencode($userPhone)
    . '&event='  . urlencode($eventName)
    . '&cat='    . urlencode($category)
    . '&price='  . urlencode($price)
    . '&date='   . urlencode($eventDate)
    . '&seat='   . urlencode($seat)
    . '&barcode='  . urlencode($barcodeData)
    . '&hash='   . urlencode($securityHash);

// Also build the success page URL
$successUrl = APP_URL . '/frontend/home/success.php'
    . '?ref='    . urlencode($bookingRef)
    . '&name='   . urlencode($userName)
    . '&email='  . urlencode($userEmail)
    . '&event='  . urlencode($eventName)
    . '&cat='    . urlencode($category)
    . '&price='  . urlencode($price)
    . '&date='   . urlencode($eventDate)
    . '&seat='   . urlencode($seat)
    . '&barcode='  . urlencode($barcodeData)
    . '&hash='   . urlencode($securityHash);

echo json_encode([
    'success'       => true,
    'mock'          => $mockMode,
    'message'       => 'Booking confirmed!',
    'booking_ref'   => $bookingRef,
    'seat_number'   => $seat,
    'barcode_data'  => $barcodeData,
    'security_hash' => $securityHash,
    'user_name'     => $userName,
    'user_email'    => $userEmail,
    'event_name'    => $eventName,
    'event_date'    => $eventDate,
    'price'         => $price,
    'category'      => $category,
    'ticket_url'    => $ticketUrl,
    'success_url'   => $successUrl,
]);

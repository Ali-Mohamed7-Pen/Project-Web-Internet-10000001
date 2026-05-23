<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — backend/register.php
// Accepts POST body as JSON or multipart/form-data.
// Returns JSON: { success: true|false, message: "...", user: {...} }
//
// FIX #1 — removed duplicate define() calls that caused PHP Fatal Error:
//           "Cannot redefine constant DB_HOST" when config.php was already
//           loaded (e.g. when auth.php or db.php was included first).
// FIX #2 — added MOCK_MODE: if MySQL is unreachable, returns a mock success
//           response so the frontend can be tested without a running database.
// ─────────────────────────────────────────────────────────────────────────────

// ── 0. Error reporting (safe for development) ────────────────────────────────
// Errors are logged but NOT printed — prevents JSON corruption.
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

// ── 1. CORS Headers ───────────────────────────────────────────────────────────
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Content-Type: application/json; charset=UTF-8');

// Handle browser pre-flight OPTIONS request immediately
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Only accept POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed. Use POST.']);
    exit;
}

// ── 2. Session ────────────────────────────────────────────────────────────────
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── 3. Load config (defines DB_HOST, DB_NAME, DB_USER, DB_PASS, DB_CHARSET) ──
// Using __DIR__ ensures this works regardless of where PHP is invoked from.
require_once __DIR__ . '/config.php';

// ── 4. Dual-body parser: accept JSON or FormData ──────────────────────────────
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $raw   = file_get_contents('php://input');
    $input = json_decode($raw, true) ?? [];
} else {
    $input = $_POST;
}

// ── 5. Extract & sanitize fields ─────────────────────────────────────────────
$name     = trim($input['name']     ?? '');
$email    = trim($input['email']    ?? '');
$password =      $input['password'] ?? '';

// ── 6. Server-side validation ─────────────────────────────────────────────────
if (empty($name) || empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'All fields (name, email, password) are required.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
    exit;
}

if (strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Password must be at least 6 characters.']);
    exit;
}

// ── 7. Database Connection (PDO) ──────────────────────────────────────────────
// FIX #2: If MySQL is not running, fall back to MOCK MODE so the frontend
//         can be tested without a database. Remove this block in production.
$mockMode = false;
$pdo      = null;

try {
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
} catch (PDOException $e) {
    // Could not connect — activate mock mode instead of returning 500
    $mockMode = true;
    error_log('[TicketHub] DB connection failed (mock mode active): ' . $e->getMessage());
}

// ── MOCK MODE: Return a fake success when DB is unavailable ──────────────────
if ($mockMode) {
    $_SESSION['user_id']    = 'mock_' . time();
    $_SESSION['user_name']  = $name;
    $_SESSION['user_email'] = $email;
    $_SESSION['user_role']  = 'user';

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Account created! (Mock Mode — DB offline, data not persisted)',
        'mock'    => true,
        'user'    => [
            'id'    => 'mock_' . time(),
            'name'  => $name,
            'email' => $email,
            'role'  => 'user',
        ]
    ]);
    exit;
}

// ── 8. Check for duplicate email ──────────────────────────────────────────────
$stmt = $pdo->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");
$stmt->execute([$email]);
if ($stmt->fetch()) {
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => 'This email address is already registered.']);
    exit;
}

// ── 9. Insert new user ────────────────────────────────────────────────────────
$hashedPassword = password_hash($password, PASSWORD_BCRYPT);

try {
    $stmt = $pdo->prepare(
        "INSERT INTO users (name, email, password, role, created_at)
         VALUES (?, ?, ?, 'user', NOW())"
    );
    $stmt->execute([$name, $email, $hashedPassword]);
    $newUserId = $pdo->lastInsertId();
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Registration failed. Please try again.']);
    exit;
}

// ── 10. Set session & return success ─────────────────────────────────────────
$_SESSION['user_id']    = $newUserId;
$_SESSION['user_name']  = $name;
$_SESSION['user_email'] = $email;
$_SESSION['user_role']  = 'user';

http_response_code(201);
echo json_encode([
    'success' => true,
    'message' => 'Account created successfully!',
    'user'    => [
        'id'    => $newUserId,
        'name'  => $name,
        'email' => $email,
        'role'  => 'user',
    ]
]);

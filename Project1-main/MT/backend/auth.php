<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — backend/auth.php
// Handles: register, login, logout, check actions via POST.
// FIX: Added MOCK_MODE so auth works even when MySQL is offline.
// FIX: display_errors=0 prevents PHP warnings from corrupting JSON output.
// ─────────────────────────────────────────────────────────────────────────────

// ── 0. Safe error reporting ───────────────────────────────────────────────────
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

// ── CORS + Session bootstrap ──────────────────────────────────────────────────
$allowedOrigins = [
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:8000',
    'http://localhost:8080',
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
} else {
    header('Access-Control-Allow-Origin: *');
}
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
header('Access-Control-Allow-Credentials: true');

// Pre-flight OPTIONS request — respond immediately
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Start session if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── Load config + db ──────────────────────────────────────────────────────────
require_once __DIR__ . '/config.php';

// ── Try to connect to DB; fall back to mock mode if unavailable ───────────────
$dbAvailable = false;
try {
    require_once __DIR__ . '/db.php';
    // Test the connection eagerly so we catch errors here rather than in Auth
    getDB();
    $dbAvailable = true;
} catch (Throwable $e) {
    error_log('[TicketHub] DB unavailable in auth.php: ' . $e->getMessage());
    $dbAvailable = false;
}

// ─────────────────────────────────────────────────────────────────────────────

class Auth {
    private $db;
    private $mockMode;

    public function __construct($pdo = null) {
        $this->db       = $pdo;
        $this->mockMode = ($pdo === null);
    }

    public function register($name, $email, $password) {
        if (empty($name) || empty($email) || empty($password)) {
            return ['success' => false, 'message' => 'All fields are required.'];
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['success' => false, 'message' => 'Invalid email address.'];
        }
        if (strlen($password) < 6) {
            return ['success' => false, 'message' => 'Password must be at least 6 characters.'];
        }

        if ($this->mockMode) {
            $this->setSession('mock_' . time(), $name, $email, 'user');
            return [
                'success' => true,
                'message' => 'Account created! (Mock Mode — DB offline)',
                'mock'    => true,
                'user'    => ['id' => 'mock_' . time(), 'name' => $name, 'email' => $email]
            ];
        }

        $stmt = $this->db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            return ['success' => false, 'message' => 'Email already registered.'];
        }

        $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $this->db->prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)");
        try {
            $stmt->execute([$name, $email, $hashedPassword]);
            $userId = $this->db->lastInsertId();
            $this->setSession($userId, $name, $email, 'user');
            return [
                'success' => true,
                'message' => 'Registration successful!',
                'user'    => ['id' => $userId, 'name' => $name, 'email' => $email]
            ];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => 'Registration failed. Please try again.'];
        }
    }

    public function login($email, $password) {
        if (empty($email) || empty($password)) {
            return ['success' => false, 'message' => 'Email and password are required.'];
        }

        if ($this->mockMode) {
            // Accept any credentials in mock mode for testing
            $this->setSession('mock_1', 'Test User', $email, 'user');
            return [
                'success' => true,
                'message' => 'Login successful! (Mock Mode — DB offline)',
                'mock'    => true,
                'user'    => ['id' => 'mock_1', 'name' => 'Test User', 'email' => $email, 'role' => 'user']
            ];
        }

        $stmt = $this->db->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password'])) {
            return ['success' => false, 'message' => 'Invalid email or password.'];
        }

        $this->setSession($user['id'], $user['name'], $user['email'], $user['role']);
        return [
            'success' => true,
            'message' => 'Login successful!',
            'user'    => [
                'id'    => $user['id'],
                'name'  => $user['name'],
                'email' => $user['email'],
                'role'  => $user['role']
            ]
        ];
    }

    public function logout() {
        session_unset();
        session_destroy();
        return ['success' => true, 'message' => 'Logged out successfully.'];
    }

    public static function isLoggedIn() {
        return isset($_SESSION['user_id']);
    }

    public static function getCurrentUser() {
        if (!self::isLoggedIn()) return null;
        return [
            'id'    => $_SESSION['user_id'],
            'name'  => $_SESSION['user_name'],
            'email' => $_SESSION['user_email'],
            'role'  => $_SESSION['user_role']
        ];
    }

    public static function isAdmin() {
        return isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'admin';
    }

    private function setSession($id, $name, $email, $role) {
        $_SESSION['user_id']    = $id;
        $_SESSION['user_name']  = $name;
        $_SESSION['user_email'] = $email;
        $_SESSION['user_role']  = $role;
    }
}

// ── Dual-body parser ──────────────────────────────────────────────────────────
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $raw   = file_get_contents('php://input');
    $input = json_decode($raw, true) ?? [];
} else {
    $input = $_POST;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($input['action'])) {
    header('Content-Type: application/json; charset=UTF-8');
    $auth = new Auth($dbAvailable ? getDB() : null);

    switch ($input['action']) {
        case 'register':
            echo json_encode($auth->register(
                trim($input['name']     ?? ''),
                trim($input['email']    ?? ''),
                      $input['password'] ?? ''
            ));
            break;

        case 'login':
            echo json_encode($auth->login(
                trim($input['email']    ?? ''),
                      $input['password'] ?? ''
            ));
            break;

        case 'logout':
            echo json_encode($auth->logout());
            break;

        case 'check':
            echo json_encode([
                'success'  => true,
                'loggedIn' => Auth::isLoggedIn(),
                'user'     => Auth::getCurrentUser()
            ]);
            break;

        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid action.']);
    }
    exit;
}

// No action specified — return a friendly status
header('Content-Type: application/json; charset=UTF-8');
echo json_encode([
    'success'     => true,
    'service'     => 'TicketHub Auth API',
    'dbAvailable' => $dbAvailable,
    'mockMode'    => !$dbAvailable,
]);

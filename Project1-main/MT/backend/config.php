<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — backend/config.php
// Central configuration. Included by all backend scripts via:
//   require_once __DIR__ . '/config.php';
// ─────────────────────────────────────────────────────────────────────────────

// ── Session bootstrap ─────────────────────────────────────────────────────────
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// ── Database credentials ───────────────────────────────────────────────────────
// Default XAMPP credentials. Change DB_NAME if your database name differs.
if (!defined('DB_HOST'))    define('DB_HOST',    'localhost');
if (!defined('DB_NAME'))    define('DB_NAME',    'ticket_booking_db');
if (!defined('DB_USER'))    define('DB_USER',    'root');
if (!defined('DB_PASS'))    define('DB_PASS',    '');
if (!defined('DB_CHARSET')) define('DB_CHARSET', 'utf8mb4');

// ── Application constants ──────────────────────────────────────────────────────
if (!defined('APP_NAME'))    define('APP_NAME',    'TicketHub');
if (!defined('APP_URL'))     define('APP_URL',     'http://localhost:8000/MT');  // FIX: removed space, matched built-in server
if (!defined('APP_VERSION')) define('APP_VERSION', '1.0.0');

// ── Absolute filesystem paths ──────────────────────────────────────────────────
// BASE_PATH = the /MT directory (parent of /backend)
if (!defined('BASE_PATH'))     define('BASE_PATH',     dirname(__DIR__));
if (!defined('FRONTEND_PATH')) define('FRONTEND_PATH', BASE_PATH . '/frontend');
if (!defined('BACKEND_PATH'))  define('BACKEND_PATH',  BASE_PATH . '/backend');
if (!defined('API_PATH'))      define('API_PATH',      BASE_PATH . '/api');

// ── Error reporting (development) ─────────────────────────────────────────────
// Set display_errors to 0 so PHP errors don't corrupt JSON responses.
// Errors are still written to the PHP error log.
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

date_default_timezone_set('Africa/Cairo');

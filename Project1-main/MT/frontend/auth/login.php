<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — frontend/auth/login.php
// Proxy: redirects already logged-in users to the home page.
// FIX: Wrapped in try/catch so a DB failure doesn't 500 this page.
// ─────────────────────────────────────────────────────────────────────────────
try {
    require_once __DIR__ . '/../../backend/auth.php';
    if (Auth::isLoggedIn()) {
        header('Location: ../home/index.html');
        exit;
    }
} catch (Throwable $e) {
    // DB unavailable — let the user see the login page anyway
    error_log('[TicketHub] login.php proxy: ' . $e->getMessage());
}

<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — frontend/auth/register.php
// Proxy: redirects logged-in users away from the register page.
// FIX: Wrapped in try/catch so a DB failure doesn't 500 this page.
//      Users without DB can still see the register form.
// ─────────────────────────────────────────────────────────────────────────────
try {
    require_once __DIR__ . '/../../backend/auth.php';
    if (Auth::isLoggedIn()) {
        header('Location: ../home/index.html');
        exit;
    }
} catch (Throwable $e) {
    // DB unavailable — let the user see the register page anyway
    error_log('[TicketHub] register.php proxy: ' . $e->getMessage());
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('togglePassword');
    const submitBtn = document.getElementById('submitBtn');
    const alertMessage = document.getElementById('alertMessage');
    const alertText = document.getElementById('alertText');

    togglePassword.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;
        togglePassword.querySelector('i').className =
            type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
    });

    function showAlert(message, type = 'error') {
        alertMessage.className = `alert-message ${type}`;
        alertMessage.style.display = 'flex';
        alertText.textContent = message;
        alertMessage.querySelector('i').className =
            type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';

        setTimeout(() => {
            alertMessage.style.display = 'none';
        }, 5000);
    }

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    emailInput.addEventListener('blur', () => {
        const error = document.getElementById('emailError');
        if (!emailInput.value.trim()) {
            error.textContent = 'Email is required';
        } else if (!validateEmail(emailInput.value)) {
            error.textContent = 'Please enter a valid email';
        } else {
            error.textContent = '';
        }
    });

    passwordInput.addEventListener('blur', () => {
        const error = document.getElementById('passwordError');
        if (!passwordInput.value) {
            error.textContent = 'Password is required';
        } else if (passwordInput.value.length < 6) {
            error.textContent = 'Password must be at least 6 characters';
        } else {
            error.textContent = '';
        }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // BACKEND URL — root-relative, auto-detected from window.location.
    // Works regardless of your htdocs folder name. Cannot mis-resolve to a dir.
    //   http://localhost/tickethub/frontend/auth/login.html
    //   → BACKEND_URL = 'http://localhost/tickethub/backend/auth.php'  ✅
    // ─────────────────────────────────────────────────────────────────────────
    // FIX: Resolve backend URL relative to this file's location.
    // From: /MT/frontend/auth/login.html → ../../backend/auth.php → /MT/backend/auth.php
    const _base = new URL('../../backend/auth.php', window.location.href);
    const BACKEND_URL = _base.href;

    console.log('[TicketHub] Backend URL resolved to:', BACKEND_URL);


    async function handleLogin(email, password) {
        const formData = new FormData();
        formData.append('action', 'login');
        formData.append('email', email);
        formData.append('password', password);

        console.log('[TicketHub] POST ->', BACKEND_URL);

        // ── 1. Attempt the request ───────────────────────────────────────────
        let response;
        try {
            response = await fetch(BACKEND_URL, {
                method: 'POST',
                body: formData,
                // credentials: 'include', // uncomment to send PHP session cookies cross-origin
            });
        } catch (networkError) {
            // TypeError: Failed to fetch  →  server is completely unreachable
            console.error('[TicketHub] Network error:', networkError);
            throw { type: 'NETWORK', message: networkError.message };
        }

        // ── 2. HTTP-level error (4xx / 5xx) ─────────────────────────────────
        if (!response.ok) {
            const body = await response.text();
            console.error('[TicketHub] HTTP', response.status, body);
            throw { type: 'HTTP', status: response.status, body };
        }

        // ── 3. Parse JSON ────────────────────────────────────────────────────
        let data;
        try {
            data = await response.json();
        } catch (parseError) {
            console.error('[TicketHub] JSON parse error:', parseError);
            throw { type: 'PARSE', message: 'Server returned non-JSON response.' };
        }

        console.log('[TicketHub] Auth response:', data);
        return data;   // { success: true/false, message: '...', user: {...} }
    }

    // ── Form submit ──────────────────────────────────────────────────────────
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        document.querySelectorAll('.input-error').forEach(el => (el.textContent = ''));
        alertMessage.style.display = 'none';

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        let isValid = true;

        if (!email) {
            document.getElementById('emailError').textContent = 'Email is required';
            isValid = false;
        } else if (!validateEmail(email)) {
            document.getElementById('emailError').textContent = 'Please enter a valid email';
            isValid = false;
        }

        if (!password) {
            document.getElementById('passwordError').textContent = 'Password is required';
            isValid = false;
        } else if (password.length < 6) {
            document.getElementById('passwordError').textContent =
                'Password must be at least 6 characters';
            isValid = false;
        }

        if (!isValid) return;

        // Show loader
        submitBtn.disabled = true;
        submitBtn.querySelector('.btn-text').style.display = 'none';
        submitBtn.querySelector('.btn-loader').style.display = 'inline-block';

        try {
            const data = await handleLogin(email, password);

            if (data.success) {
                // Store non-sensitive user info for use across pages
                sessionStorage.setItem('tickethub_user', JSON.stringify(data.user));
                showAlert('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = '../home/index.html';
                }, 1000);
            } else {
                // Wrong credentials — PHP returned success: false
                showAlert(data.message || 'Invalid email or password.', 'error');
            }

        } catch (err) {
            // Distinguish the error type for a meaningful user message
            if (err.type === 'NETWORK') {
                showAlert(
                    'Cannot reach the server. ' +
                    'Make sure XAMPP is running and open this page via http://localhost — not file://',
                    'error'
                );
            } else if (err.type === 'HTTP') {
                showAlert(`Server error (HTTP ${err.status}). Please try again later.`, 'error');
            } else if (err.type === 'PARSE') {
                showAlert('Unexpected server response. Check the browser console for details.', 'error');
            } else {
                showAlert('Connection error. Please try again later.', 'error');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.querySelector('.btn-text').style.display = 'inline';
            submitBtn.querySelector('.btn-loader').style.display = 'none';
        }
    });

    // Input focus effects
    document.querySelectorAll('.input-wrapper input').forEach(input => {
        input.addEventListener('focus', () => {
            input.closest('.input-group').classList.add('focused');
        });
        input.addEventListener('blur', () => {
            input.closest('.input-group').classList.remove('focused');
        });
    });
});

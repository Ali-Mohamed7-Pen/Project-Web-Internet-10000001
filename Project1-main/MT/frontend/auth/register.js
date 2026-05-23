document.addEventListener('DOMContentLoaded', () => {

    // ── DOM References ────────────────────────────────────────────────────────
    const form           = document.getElementById('registerForm');
    const nameInput      = document.getElementById('name');
    const emailInput     = document.getElementById('email');
    const passwordInput  = document.getElementById('password');
    const confirmInput   = document.getElementById('confirmPassword');
    const togglePassword = document.getElementById('togglePassword');
    const submitBtn      = document.getElementById('submitBtn');
    const alertMessage   = document.getElementById('alertMessage');
    const alertText      = document.getElementById('alertText');
    const strengthBar    = document.getElementById('passwordStrength');
    const strengthFill   = document.getElementById('strengthFill');
    const strengthText   = document.getElementById('strengthText');

    // ─────────────────────────────────────────────────────────────────────────
    // BACKEND URL — points to the standalone register.php endpoint.
    // Auto-detected from window.location, so it works regardless of your
    // htdocs folder name (tickethub, project, anything).
    //
    //   http://localhost/tickethub/frontend/auth/register.html
    //   → BACKEND_URL = 'http://localhost/tickethub/backend/register.php'  ✅
    // ─────────────────────────────────────────────────────────────────────────
    // FIX: Resolve backend URL relative to this file's location.
    // From: /MT/frontend/auth/register.html
    // We go up 2 levels (../../) to reach /MT/, then append backend/register.php
    // This works correctly on PHP built-in server (port 8000) and XAMPP.
    const _base = new URL('../../backend/register.php', window.location.href);
    const BACKEND_URL = _base.href;

    console.log('[TicketHub] Register endpoint:', BACKEND_URL);

    // ── Password visibility toggle ────────────────────────────────────────────
    togglePassword.addEventListener('click', () => {
        const type = passwordInput.type === 'password' ? 'text' : 'password';
        passwordInput.type = type;
        togglePassword.querySelector('i').className =
            type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
    });

    // Inject a toggle button for confirmPassword
    const confirmWrapper = confirmInput.closest('.input-wrapper');
    if (!document.getElementById('toggleConfirmPassword')) {
        const confirmToggle  = document.createElement('button');
        confirmToggle.type      = 'button';
        confirmToggle.className = 'toggle-password';
        confirmToggle.id        = 'toggleConfirmPassword';
        confirmToggle.innerHTML = '<i class="fas fa-eye"></i>';
        confirmWrapper.appendChild(confirmToggle);
        confirmToggle.addEventListener('click', () => {
            const type = confirmInput.type === 'password' ? 'text' : 'password';
            confirmInput.type = type;
            confirmToggle.querySelector('i').className =
                type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
        });
    }

    // ── Alert helper ──────────────────────────────────────────────────────────
    function showAlert(message, type = 'error') {
        alertMessage.className = `alert-message ${type}`;
        alertMessage.style.display = 'flex';
        alertText.textContent = message;
        alertMessage.querySelector('i').className =
            type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
        setTimeout(() => { alertMessage.style.display = 'none'; }, 6000);
    }

    // ── Validators ────────────────────────────────────────────────────────────
    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // ── Password strength meter ───────────────────────────────────────────────
    const STRENGTH_LEVELS = [
        { text: 'Very Weak',   color: '#FF4757', width: '20%'  },
        { text: 'Weak',        color: '#FF6B6B', width: '40%'  },
        { text: 'Fair',        color: '#FFA06B', width: '60%'  },
        { text: 'Strong',      color: '#00D4AA', width: '80%'  },
        { text: 'Very Strong', color: '#00B894', width: '100%' },
    ];

    function checkPasswordStrength(password) {
        let score = 0;
        if (password.length >= 6)           score++;
        if (password.length >= 10)          score++;
        if (/[A-Z]/.test(password))         score++;
        if (/[0-9]/.test(password))         score++;
        if (/[^A-Za-z0-9]/.test(password))  score++;

        const level = STRENGTH_LEVELS[Math.min(score, 4)];
        strengthFill.style.width      = level.width;
        strengthFill.style.background = level.color;
        strengthText.textContent      = level.text;
        strengthText.style.color      = level.color;
    }

    passwordInput.addEventListener('input', () => {
        strengthBar.style.display = passwordInput.value.length > 0 ? 'flex' : 'none';
        if (passwordInput.value.length > 0) checkPasswordStrength(passwordInput.value);
        if (confirmInput.value) triggerConfirmCheck();
    });

    // ── Real-time confirm-password match indicator ────────────────────────────
    function triggerConfirmCheck() {
        const err = document.getElementById('confirmPasswordError');
        if (!confirmInput.value) {
            err.textContent = '';
        } else if (confirmInput.value !== passwordInput.value) {
            err.textContent = 'Passwords do not match';
            err.style.color = '#FF4757';
        } else {
            err.textContent = '✓ Passwords match';
            err.style.color = '#00B894';
        }
    }
    confirmInput.addEventListener('input', triggerConfirmCheck);

    // ── Blur validation ───────────────────────────────────────────────────────
    nameInput.addEventListener('blur', () => {
        document.getElementById('nameError').textContent =
            !nameInput.value.trim() ? 'Full name is required' : '';
    });
    emailInput.addEventListener('blur', () => {
        const err = document.getElementById('emailError');
        if (!emailInput.value.trim())              err.textContent = 'Email is required';
        else if (!validateEmail(emailInput.value)) err.textContent = 'Please enter a valid email';
        else                                       err.textContent = '';
    });
    passwordInput.addEventListener('blur', () => {
        const err = document.getElementById('passwordError');
        if (!passwordInput.value)                err.textContent = 'Password is required';
        else if (passwordInput.value.length < 6) err.textContent = 'Minimum 6 characters';
        else                                     err.textContent = '';
    });
    confirmInput.addEventListener('blur', triggerConfirmCheck);

    // ── Core sign-up function (sends JSON body) ───────────────────────────────
    /**
     * handleSignUp
     *   Sends { name, email, password, action } as JSON to the PHP backend.
     *
     * Throws a typed error object:
     *   { type: 'NETWORK' }          → server unreachable (XAMPP down / file://)
     *   { type: 'HTTP', status }     → server returned 4xx/5xx
     *   { type: 'PARSE' }            → response was not valid JSON
     *
     * Returns the parsed JSON on both success and credential-failure paths.
     */
    async function handleSignUp(name, email, password) {

        // Send as JSON — cleaner than FormData and works with all backends
        const payload = JSON.stringify({
            action:   'register',
            name:     name,
            email:    email,
            password: password,
        });

        console.log('[TicketHub] POST ->', BACKEND_URL);

        // 1 ── Network layer
        let response;
        try {
            response = await fetch(BACKEND_URL, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    payload,
                // credentials: 'include',  // uncomment if you need cross-origin sessions
            });
        } catch (networkErr) {
            // TypeError: Failed to fetch → server is completely unreachable
            console.error('[TicketHub] Network error:', networkErr);
            throw { type: 'NETWORK', detail: networkErr.message };
        }

        // 2 ── HTTP-level error (e.g., PHP 500 fatal)
        if (!response.ok) {
            const body = await response.text();
            console.error(`[TicketHub] HTTP ${response.status}:`, body);
            throw { type: 'HTTP', status: response.status, detail: body };
        }

        // 3 ── Parse JSON
        let data;
        try {
            data = await response.json();
        } catch (parseErr) {
            console.error('[TicketHub] JSON parse failed:', parseErr);
            throw { type: 'PARSE', detail: 'Server returned non-JSON.' };
        }

        console.log('[TicketHub] Register response:', data);
        return data;  // { success: true|false, message: '...', user: {...} }
    }

    // ── Form submit ───────────────────────────────────────────────────────────
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        document.querySelectorAll('.input-error').forEach(el => (el.textContent = ''));
        alertMessage.style.display = 'none';

        const name     = nameInput.value.trim();
        const email    = emailInput.value.trim();
        const password = passwordInput.value;
        const confirm  = confirmInput.value;
        const agreed   = document.getElementById('agreeTerms').checked;
        let   isValid  = true;

        // ── Client-side validation ────────────────────────────────────────────
        if (!name) {
            document.getElementById('nameError').textContent = 'Full name is required';
            isValid = false;
        }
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
            document.getElementById('passwordError').textContent = 'Minimum 6 characters';
            isValid = false;
        }
        if (password !== confirm) {
            const err = document.getElementById('confirmPasswordError');
            err.textContent = 'Passwords do not match';
            err.style.color = '#FF4757';
            isValid = false;
        }
        if (!agreed) {
            showAlert('Please agree to the Terms & Conditions to continue.', 'error');
            isValid = false;
        }

        if (!isValid) return;

        // Show loader
        submitBtn.disabled = true;
        submitBtn.querySelector('.btn-text').style.display   = 'none';
        submitBtn.querySelector('.btn-loader').style.display = 'inline-block';

        try {
            const data = await handleSignUp(name, email, password);

            if (data.success) {
                sessionStorage.setItem('tickethub_registered_email', email);
                showAlert('Account created! Redirecting to login...', 'success');
                setTimeout(() => {
                    window.location.href = '../auth/login.html';
                }, 1500);
            } else {
                // Business-logic error from PHP (e.g. "Email already registered")
                showAlert(data.message || 'Registration failed. Please try again.', 'error');
            }

        } catch (err) {
            if (err.type === 'NETWORK') {
                showAlert(
                    '⚠ Cannot reach the server. Open this page via http://localhost (see setup guide).',
                    'error'
                );
            } else if (err.type === 'HTTP') {
                showAlert(`Server error (HTTP ${err.status}). Check PHP error log.`, 'error');
            } else if (err.type === 'PARSE') {
                showAlert(
                    'Unexpected server response. Open DevTools → Network to inspect the reply.',
                    'error'
                );
            } else {
                showAlert('Connection error. Please try again later.', 'error');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.querySelector('.btn-text').style.display   = 'inline';
            submitBtn.querySelector('.btn-loader').style.display = 'none';
        }
    });

    // ── Input focus effects ───────────────────────────────────────────────────
    document.querySelectorAll('.input-wrapper input').forEach(input => {
        input.addEventListener('focus', () => input.closest('.input-group').classList.add('focused'));
        input.addEventListener('blur',  () => input.closest('.input-group').classList.remove('focused'));
    });
});

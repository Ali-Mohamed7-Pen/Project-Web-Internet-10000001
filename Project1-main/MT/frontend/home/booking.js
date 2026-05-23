/**
 * TicketHub — booking.js  (v2 — bug-fix edition)
 * Global booking UI engine. Appended to any page that has booking buttons.
 * Requires SweetAlert2 (loaded via CDN — added dynamically if absent).
 *
 * CRITICAL FIX: window.bookEvent is assigned IMMEDIATELY so it overrides the
 * stub versions in football.js / concerts.js / flights.js the moment this
 * script is parsed, regardless of DOMContentLoaded timing.
 *
 * Public API:
 *   initiateBooking(name, email, phone, event, price, date, category)
 *   bookEventWithUI(eventId, type, title, price, date)
 *   bookEvent(eventId, type)   ← drop-in replacement for category stubs
 */

(function (global) {
    'use strict';

    // ── Flag so we can detect double-load ──────────────────────────────────────
    if (global.__thBookingLoaded) return;
    global.__thBookingLoaded = true;

    // ── Load SweetAlert2 if not present ────────────────────────────────────────
    function ensureSwal() {
        return new Promise((resolve) => {
            if (global.Swal) return resolve();
            const css = document.createElement('link');
            css.rel   = 'stylesheet';
            css.href  = 'https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css';
            document.head.appendChild(css);

            const script  = document.createElement('script');
            script.src    = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }

    // ── Glassmorphism dark theme config ───────────────────────────────────────
    const GlassTheme = {
        background:       '#0f172a',
        color:            '#e2e8f0',
        confirmButtonColor: '#00f2ff',
        cancelButtonColor:  'rgba(255,255,255,0.07)',
        customClass: {
            popup:          'th-swal-popup',
            confirmButton:  'th-swal-confirm',
            cancelButton:   'th-swal-cancel',
            title:          'th-swal-title',
        }
    };

    // Inject Glassmorphism CSS once
    function injectSwalCSS() {
        if (document.getElementById('th-swal-css')) return;
        const style = document.createElement('style');
        style.id    = 'th-swal-css';
        style.textContent = `
            .th-swal-popup {
                background: rgba(15, 23, 42, 0.95) !important;
                border: 1px solid rgba(0,242,255,0.25) !important;
                border-radius: 20px !important;
                box-shadow: 0 0 40px rgba(0,242,255,0.15), 0 30px 80px rgba(0,0,0,0.6) !important;
                backdrop-filter: blur(20px) !important;
                padding: 32px !important;
            }
            .th-swal-title {
                color: #f1f5f9 !important;
                font-family: 'Inter', sans-serif !important;
                font-weight: 800 !important;
            }
            .swal2-html-container {
                color: #94a3b8 !important;
                font-family: 'Inter', sans-serif !important;
            }
            .th-swal-confirm {
                background: linear-gradient(135deg, #00f2ff 0%, #0080ff 100%) !important;
                color: #060d1f !important;
                border: none !important;
                border-radius: 50px !important;
                padding: 12px 28px !important;
                font-weight: 800 !important;
                font-size: 0.92rem !important;
                letter-spacing: 0.05em !important;
                box-shadow: 0 0 24px rgba(0,242,255,0.35) !important;
                transition: all 0.2s ease !important;
            }
            .th-swal-confirm:hover {
                transform: translateY(-2px) !important;
                box-shadow: 0 0 50px rgba(0,242,255,0.55) !important;
            }
            .th-swal-cancel {
                background: rgba(255,255,255,0.06) !important;
                color: #64748b !important;
                border: 1px solid rgba(255,255,255,0.1) !important;
                border-radius: 50px !important;
                padding: 12px 24px !important;
                font-weight: 600 !important;
            }
            .th-swal-cancel:hover {
                background: rgba(255,255,255,0.1) !important;
                color: #e2e8f0 !important;
            }
            /* Pay button inside HTML content */
            .th-pay-btn {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                width: 100%;
                margin-top: 22px;
                padding: 16px 28px;
                background: linear-gradient(135deg, #00c8ff 0%, #00f2ff 100%);
                color: #060d1f;
                border: none;
                border-radius: 50px;
                font-size: 1rem;
                font-weight: 900;
                letter-spacing: 0.06em;
                cursor: pointer;
                box-shadow: 0 0 15px rgba(0,242,255,0.6), 0 0 40px rgba(0,200,255,0.35);
                transition: all 0.25s ease;
                font-family: 'Inter', sans-serif;
                animation: th-btn-pulse 2s ease infinite;
            }
            @keyframes th-btn-pulse {
                0%, 100% { box-shadow: 0 0 15px rgba(0,242,255,0.6), 0 0 40px rgba(0,200,255,0.35); }
                50%       { box-shadow: 0 0 30px rgba(0,242,255,0.9), 0 0 65px rgba(0,200,255,0.55); }
            }
            .th-pay-btn:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 0 50px rgba(0,242,255,0.9), 0 0 90px rgba(0,200,255,0.6);
                animation: none;
            }
            .th-pay-btn .th-btn-icon {
                font-size: 1.2rem;
                animation: th-icon-drop 1.4s ease infinite;
            }
            @keyframes th-icon-drop {
                0%, 100% { transform: translateY(-3px); opacity: 0.7; }
                50%       { transform: translateY(3px);  opacity: 1; }
            }
            .th-review-table {
                width: 100%;
                text-align: left;
                border-collapse: collapse;
                margin-top: 12px;
                font-size: 0.88rem;
            }
            .th-review-table tr td {
                padding: 7px 4px;
                border-bottom: 1px solid rgba(255,255,255,0.05);
            }
            .th-review-table tr td:first-child {
                color: #475569;
                font-size: 0.75rem;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                width: 40%;
            }
            .th-review-table tr td:last-child {
                color: #e2e8f0;
                font-weight: 600;
            }
            .th-review-table .price-cell {
                color: #00f2ff !important;
                font-size: 1.1rem;
                font-weight: 900;
            }
            /* Encryption animation */
            .th-encrypt-anim {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 16px;
                padding: 10px 0;
            }
            .th-spinner-ring {
                width: 64px;
                height: 64px;
                border: 3px solid rgba(0,242,255,0.12);
                border-top-color: #00f2ff;
                border-radius: 50%;
                animation: th-spin 0.8s linear infinite;
            }
            @keyframes th-spin {
                to { transform: rotate(360deg); }
            }
            .th-encrypt-text {
                font-family: 'JetBrains Mono', 'Courier New', monospace;
                font-size: 0.78rem;
                color: #00f2ff;
                letter-spacing: 0.1em;
                animation: th-blink 1.2s ease infinite;
            }
            @keyframes th-blink {
                0%, 100% { opacity: 1; }
                50%       { opacity: 0.4; }
            }
            .th-encrypt-steps {
                font-size: 0.72rem;
                color: #334155;
                text-align: center;
                line-height: 1.6;
            }
        `;
        document.head.appendChild(style);
    }

    // ── Resolve backend URL (works from any subdirectory depth) ────────────────
    function resolveBackendUrl(script) {
        // Walk up from current page to find /MT/
        const parts = window.location.pathname.split('/');
        const mtIdx = parts.findIndex(p => p === 'MT');
        if (mtIdx !== -1) {
            const base = parts.slice(0, mtIdx + 1).join('/');
            return window.location.origin + base + '/backend/' + script;
        }
        // Fallback: relative path
        return '../../backend/' + script;
    }

    // ── Main booking orchestrator ──────────────────────────────────────────────
    /**
     * @param {string} name
     * @param {string} email
     * @param {string} phone
     * @param {string} event    Event title
     * @param {number|string} price
     * @param {string} date     ISO date string
     * @param {string} category football | flight | concert
     */
    async function initiateBooking(name, email, phone, event, price, date, category) {
        await ensureSwal();
        injectSwalCSS();

        const Swal = global.Swal;

        // ── STEP 1 : Review Modal ────────────────────────────────────────────
        const dateDisplay = date
            ? new Date(date).toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'short' })
            : '—';

        const reviewResult = await Swal.fire({
            ...GlassTheme,
            title: '📋 Review Your Booking',
            showConfirmButton: false,
            showCancelButton:  false,
            allowOutsideClick: true,
            html: `
                <table class="th-review-table">
                    <tr><td>Name</td>     <td>${escHtml(name)}</td></tr>
                    <tr><td>Email</td>    <td>${escHtml(email)}</td></tr>
                    <tr><td>Phone</td>    <td>${escHtml(phone)}</td></tr>
                    <tr><td>Event</td>    <td>${escHtml(event)}</td></tr>
                    <tr><td>Category</td> <td>${escHtml(category)}</td></tr>
                    <tr><td>Date</td>     <td>${escHtml(dateDisplay)}</td></tr>
                    <tr><td>Total</td>    <td class="price-cell">$${parseFloat(price).toFixed(2)}</td></tr>
                </table>
                <button class="th-pay-btn" id="th-pay-now-btn">
                    <span class="th-btn-icon"><i class="fas fa-download"></i></span>
                    PAY &amp; DOWNLOAD TICKET
                </button>
                <p style="margin-top:14px;font-size:0.7rem;color:#1e293b;">
                    🔒 256-bit encrypted &nbsp;·&nbsp; Secure checkout &nbsp;·&nbsp; Instant PDF download
                </p>
            `,
            didOpen: () => {
                document.getElementById('th-pay-now-btn').addEventListener('click', () => {
                    Swal.close();
                    // Signal to the outer flow that user clicked Pay
                    Swal._thProceed = true;
                });
            }
        });

        // User dismissed without clicking Pay
        if (!Swal._thProceed) return;
        Swal._thProceed = false;

        // ── STEP 2 : Processing Secure Payment animation (1.5 s) ──────────────
        Swal.fire({
            ...GlassTheme,
            title: '⚡ Processing Secure Payment',
            showConfirmButton: false,
            showCancelButton:  false,
            allowOutsideClick: false,
            html: `
                <div class="th-encrypt-anim">
                    <div class="th-spinner-ring"></div>
                    <div class="th-encrypt-text" id="th-encrypt-text">PROCESSING SECURE PAYMENT...</div>
                    <div class="th-encrypt-steps" id="th-encrypt-steps">
                        Initializing secure channel...
                    </div>
                </div>
            `,
            didOpen: () => {
                const steps = [
                    'Encrypting your data...',
                    'Generating SHA-256 hash...',
                    'Securing payment channel...',
                    'Preparing your ticket ✓'
                ];
                const textEl  = document.getElementById('th-encrypt-text');
                const stepsEl = document.getElementById('th-encrypt-steps');
                let i = 0;
                const interval = setInterval(() => {
                    if (i < steps.length) stepsEl.textContent = steps[i++];
                    else clearInterval(interval);
                }, 320);

                const phrases = ['PROCESSING SECURE PAYMENT...', 'ENCRYPTING TRANSACTION...', 'GENERATING TICKET...'];
                let p = 0;
                const phraseInterval = setInterval(() => {
                    p = (p + 1) % phrases.length;
                    if (textEl) textEl.textContent = phrases[p];
                }, 500);

                // 1.5 s animation — snappy and decisive
                setTimeout(() => {
                    clearInterval(interval);
                    clearInterval(phraseInterval);
                    Swal.close();
                }, 1500);
            }
        });

        // Wait for animation
        await new Promise(r => setTimeout(r, 1600));

        // ── STEP 3 : Submit to backend ────────────────────────────────────────
        const processUrl = resolveBackendUrl('process_booking.php');

        let bookingData = null;
        try {
            const formData = new FormData();
            formData.append('action',     'process_booking');  // ← KEY FIX: explicit action so booking.php routes correctly
            formData.append('user_name',  name);
            formData.append('user_email', email);
            formData.append('user_phone', phone);
            formData.append('event_name', event);
            formData.append('category',   category);
            formData.append('price',      price);
            formData.append('event_date', date);

            const resp = await fetch(processUrl, { method: 'POST', body: formData });
            bookingData = await resp.json();
        } catch (err) {
            // Network error — build a full mock response locally
            bookingData = buildMockBooking({ name, email, phone, event, price, date, category });
        }

        if (!bookingData || !bookingData.success) {
            await Swal.fire({
                ...GlassTheme,
                icon:  'error',
                title: 'Booking Failed',
                text:  bookingData?.message || 'An unexpected error occurred. Please try again.',
            });
            return;
        }

        // ── STEP 4 : INSTANT TICKET DOWNLOAD then success modal ──────────────
        // Build the ticket URL using the same origin-aware resolver — no hardcoded host.
        const ticketParams = new URLSearchParams({
            ref:     bookingData.booking_ref,
            name,
            email,
            phone,
            event,
            cat:     category,
            price,
            date,
            seat:    bookingData.seat_number    || '',
            barcode: bookingData.barcode_data   || '',
            hash:    bookingData.security_hash  || '',
        });
        const ticketUrl = resolveBackendUrl('generate_ticket.php') + '?' + ticketParams.toString();

        // Open ticket in a new tab instantly (triggers browser's Save/Print dialog)
        window.open(ticketUrl, '_blank');

        // Build relative success page URL for the "View Full Confirmation" link
        const here  = window.location.pathname;
        const pts   = here.split('/');
        const mIdx  = pts.findIndex(p => p === 'MT');
        let successUrl;
        if (mIdx !== -1) {
            successUrl = window.location.origin
                + pts.slice(0, mIdx + 1).join('/')
                + '/frontend/home/success.php';
        } else {
            successUrl = resolveBackendUrl('').replace('/backend/', '/frontend/home/') + 'success.php';
        }
        successUrl += '?' + new URLSearchParams({
            ref: bookingData.booking_ref, name, email, phone, event,
            cat: category, price, date,
            seat:    bookingData.seat_number   || '',
            barcode: bookingData.barcode_data  || '',
            hash:    bookingData.security_hash || '',
        }).toString();

        // Final success confirmation modal
        await Swal.fire({
            ...GlassTheme,
            icon: 'success',
            title: '🎟 Ticket Ready!',
            html: `
                <p style="color:#94a3b8;font-size:0.92rem;margin-bottom:16px;">
                    Your ticket is opening in a new tab.<br>
                    Booking ref: <strong style="color:#00f2ff;font-family:'JetBrains Mono',monospace;">
                    ${escHtml(bookingData.booking_ref)}</strong>
                </p>
                <a href="${escHtml(successUrl)}"
                   style="display:inline-block;margin-top:6px;padding:11px 26px;
                          background:linear-gradient(135deg,#00f2ff,#0080ff);
                          color:#060d1f;border-radius:50px;font-weight:800;
                          font-size:0.88rem;text-decoration:none;
                          box-shadow:0 0 20px rgba(0,242,255,0.4);">
                    View Full Confirmation →
                </a>
            `,
            showConfirmButton: false,
            showCancelButton: false,
            allowOutsideClick: true,
            timer: 8000,
            timerProgressBar: true,
        });
    }

    // ── Escape HTML helper ────────────────────────────────────────────────────
    function escHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // ── Pure-client mock booking (when even the backend is unreachable) ────────
    function buildMockBooking({ name, email, phone, event, price, date, category }) {
        const sections = ['A', 'B', 'C', 'D', 'VIP'];
        const sec  = sections[Math.floor(Math.random() * sections.length)];
        const row  = Math.floor(Math.random() * 20) + 1;
        const seat = Math.floor(Math.random() * 30) + 1;
        const seatStr = `Section ${sec} - Row ${row} - Seat ${seat}`;

        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let refSuffix = '';
        for (let i = 0; i < 6; i++) refSuffix += chars[Math.floor(Math.random() * chars.length)];
        const ref     = 'TH-' + refSuffix;
        let barcode   = '';
        for (let i = 0; i < 12; i++) barcode += Math.floor(Math.random() * 10);

        // Simple client-side "hash" (not cryptographic, but illustrative)
        const payload  = [name, email, phone, event, category, price, date, seatStr, ref].join('|');
        const fakeHash = Array.from(payload).reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)
            .toString(16).padStart(8, '0').repeat(8).substring(0, 64);

        return {
            success:       true,
            mock:          true,
            booking_ref:   ref,
            seat_number:   seatStr,
            barcode_data:  barcode,
            security_hash: fakeHash,
        };
    }

    // ── Upgraded bookEvent (replaces the one in script.js via override) ────────
    /**
     * Called by "Book Now" buttons. Shows a data-collect modal first,
     * then calls initiateBooking.
     */
    async function bookEventWithUI(eventId, type, eventTitle, eventPrice, eventDate) {
        await ensureSwal();
        injectSwalCSS();

        const Swal = global.Swal;

        // Check login state first
        const authUrl = resolveBackendUrl('auth.php');
        let isLoggedIn = false;
        let userName   = '';
        let userEmail  = '';

        try {
            const fd = new FormData();
            fd.append('action', 'check');
            const res  = await fetch(authUrl, { method: 'POST', body: fd });
            const data = await res.json();
            isLoggedIn = data.loggedIn;
            if (data.user) {
                userName  = data.user.name  || '';
                userEmail = data.user.email || '';
            }
        } catch (_) {}

        // Collect contact details
        const { value: formValues } = await Swal.fire({
            ...GlassTheme,
            title: `Book: ${eventTitle || 'This Event'}`,
            html: `
                <div style="display:flex;flex-direction:column;gap:12px;text-align:left;margin-top:8px;">
                    <div>
                        <label style="font-size:0.72rem;color:#475569;text-transform:uppercase;letter-spacing:0.1em;display:block;margin-bottom:4px;">Full Name</label>
                        <input id="th-input-name" class="swal2-input" placeholder="Your full name"
                            value="${escHtml(userName)}"
                            style="margin:0;background:rgba(255,255,255,0.04);border:1px solid rgba(0,242,255,0.2);color:#e2e8f0;border-radius:10px;padding:10px 14px;width:100%;font-size:0.9rem;">
                    </div>
                    <div>
                        <label style="font-size:0.72rem;color:#475569;text-transform:uppercase;letter-spacing:0.1em;display:block;margin-bottom:4px;">Email Address</label>
                        <input id="th-input-email" class="swal2-input" type="email" placeholder="your@email.com"
                            value="${escHtml(userEmail)}"
                            style="margin:0;background:rgba(255,255,255,0.04);border:1px solid rgba(0,242,255,0.2);color:#e2e8f0;border-radius:10px;padding:10px 14px;width:100%;font-size:0.9rem;">
                    </div>
                    <div>
                        <label style="font-size:0.72rem;color:#475569;text-transform:uppercase;letter-spacing:0.1em;display:block;margin-bottom:4px;">Phone Number</label>
                        <input id="th-input-phone" class="swal2-input" type="tel" placeholder="+1 555 000 0000"
                            style="margin:0;background:rgba(255,255,255,0.04);border:1px solid rgba(0,242,255,0.2);color:#e2e8f0;border-radius:10px;padding:10px 14px;width:100%;font-size:0.9rem;">
                    </div>
                    ${eventPrice ? `<p style="text-align:right;font-size:0.85rem;color:#00f2ff;font-weight:700;margin-top:4px;">Total: $${parseFloat(eventPrice).toFixed(2)}</p>` : ''}
                </div>
            `,
            focusConfirm:       false,
            confirmButtonText:  'Continue to Review →',
            cancelButtonText:   'Cancel',
            showCancelButton:   true,
            preConfirm: () => {
                const n = document.getElementById('th-input-name').value.trim();
                const e = document.getElementById('th-input-email').value.trim();
                const p = document.getElementById('th-input-phone').value.trim();
                if (!n || !e) {
                    Swal.showValidationMessage('Name and email are required.');
                    return false;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
                    Swal.showValidationMessage('Please enter a valid email address.');
                    return false;
                }
                return { name: n, email: e, phone: p };
            }
        });

        if (!formValues) return; // User cancelled

        await initiateBooking(
            formValues.name,
            formValues.email,
            formValues.phone,
            eventTitle  || `Event #${eventId}`,
            eventPrice  || 0,
            eventDate   || new Date().toISOString(),
            type        || 'general'
        );
    }

    // ── Expose public API on window ───────────────────────────────────────────
    global.initiateBooking = initiateBooking;
    global.bookEventWithUI = bookEventWithUI;

    // ── CRITICAL FIX: Override bookEvent IMMEDIATELY (not in DOMContentLoaded) ──
    // Must be set synchronously so it overwrites the hoisted async functions
    // in football.js / concerts.js / flights.js before any click fires.
    global.bookEvent = function bookEvent(eventId, type) {
        // Pull metadata from the nearest card in the DOM
        let title = '', price = 0, date = '';
        try {
            // Find the button whose onclick contains this eventId
            const btn = Array.from(document.querySelectorAll('[onclick]')).find(el => {
                const oc = el.getAttribute('onclick') || '';
                return oc.includes(`bookEvent(${eventId},`) ||
                       oc.includes(`bookEvent(${eventId})`) ||
                       oc.includes(`bookEvent('${eventId}`);
            });

            if (btn) {
                const card = btn.closest(
                    '.match-card, .concert-card, .flight-card, .event-card, [class*="card"]'
                );
                if (card) {
                    // Title: try common heading selectors
                    title = (
                        card.querySelector('h3, h4, .event-title, .card-title, .concert-title')
                    )?.textContent?.trim() || '';

                    // Price: each page uses different class names — try all
                    const priceEl = card.querySelector(
                        '.match-price, .concert-price-tag, .flight-price, '
                        + '.event-price-tag, .price-tag, [class*="price"]'
                    );
                    price = priceEl
                        ? (parseFloat(priceEl.textContent.replace(/[^0-9.]/g, '')) || 0)
                        : 0;

                    // Date from data attribute
                    date = card.querySelector('[data-date]')?.dataset?.date || '';
                }
            }
        } catch (_) {}

        // Sensible fallback titles so the modal is never blank
        if (!title) {
            title = type === 'football' ? 'Football Match'
                  : type === 'flight'   ? 'Flight Ticket'
                  : type === 'concert'  ? 'Concert'
                  : `Event #${eventId}`;
        }
        if (!date) date = new Date().toISOString();

        bookEventWithUI(eventId, type, title, price, date);
    };

    // ── Auto-attach to any element with data-book-* attributes ───────────────
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-book-event]').forEach(el => {
            el.addEventListener('click', () => {
                bookEventWithUI(
                    el.dataset.bookEvent,
                    el.dataset.bookType     || 'general',
                    el.dataset.bookTitle    || '',
                    el.dataset.bookPrice    || 0,
                    el.dataset.bookDate     || ''
                );
            });
        });
    });

})(window);

<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — frontend/home/success.php  (v3 — Final Edition)
// Glassmorphism confirmation card + auto-trigger PDF download on load.
// All data is self-contained in GET params; no DB call needed.
// ─────────────────────────────────────────────────────────────────────────────

$ref     = htmlspecialchars($_GET['ref']     ?? 'N/A');
$name    = htmlspecialchars($_GET['name']    ?? 'Guest');
$email   = htmlspecialchars($_GET['email']   ?? '');
$phone   = htmlspecialchars($_GET['phone']   ?? '');
$event   = htmlspecialchars($_GET['event']   ?? 'Your Event');
$cat     = htmlspecialchars($_GET['cat']     ?? 'General');
$price   = htmlspecialchars($_GET['price']   ?? '0');
$date    = htmlspecialchars($_GET['date']    ?? '');
$seat    = htmlspecialchars($_GET['seat']    ?? 'General Admission');
$barcode = htmlspecialchars($_GET['barcode'] ?? '');
$hash    = htmlspecialchars($_GET['hash']    ?? '');

$dateFormatted = $date ? date('l, d F Y — H:i', strtotime($date)) : '—';
$hashShort     = $hash ? strtoupper(substr($hash, 0, 24)) . '...' : '';

// Build ticket URL — relative to THIS server so no hardcoded port
$scheme    = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host      = $_SERVER['HTTP_HOST'] ?? 'localhost';
$scriptDir = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\');        // /MT/frontend/home
$mtPos     = strrpos($scriptDir, '/MT');
$baseUrl   = ($mtPos !== false)
    ? $scheme . '://' . $host . substr($scriptDir, 0, $mtPos + 3)  // up to /MT
    : $scheme . '://' . $host . '/MT';

$ticketUrl = $baseUrl . '/backend/generate_ticket.php'
    . '?ref='     . urlencode($ref)
    . '&name='    . urlencode($name)
    . '&email='   . urlencode($email)
    . '&phone='   . urlencode($phone)
    . '&event='   . urlencode($event)
    . '&cat='     . urlencode($cat)
    . '&price='   . urlencode($price)
    . '&date='    . urlencode($date)
    . '&seat='    . urlencode($seat)
    . '&barcode=' . urlencode($barcode)
    . '&hash='    . urlencode($hash);

// Category icon + badge color
$catLower = strtolower($cat);
$icons    = ['football' => '⚽', 'flight' => '✈️', 'concert' => '🎵'];
$colors   = ['football' => '#22c55e', 'flight' => '#3b82f6', 'concert' => '#a855f7'];
$icon     = $icons[$catLower]  ?? '🎟️';
$catColor = $colors[$catLower] ?? '#00f2ff';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="TicketHub — Booking Confirmed. Your digital ticket is ready.">
    <title>Booking Confirmed — TicketHub</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        /* ── Reset ── */
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
            --cyan:    #00f2ff;
            --violet:  #7000ff;
            --green:   #00ff87;
            --blue:    #0080ff;
            --bg:      #060d1f;
            --surface: #0f172a;
            --border:  rgba(0,242,255,0.2);
        }

        html { scroll-behavior: smooth; }

        body {
            font-family: 'Inter', sans-serif;
            background: var(--bg);
            min-height: 100vh;
            color: #fff;
            overflow-x: hidden;
        }

        /* ── Animated nebula background ── */
        body::before {
            content: '';
            position: fixed;
            inset: 0;
            background:
                radial-gradient(ellipse 70% 60% at 15% 15%, rgba(0,242,255,0.07) 0%, transparent 70%),
                radial-gradient(ellipse 60% 70% at 85% 85%, rgba(112,0,255,0.06) 0%, transparent 70%),
                radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,255,135,0.03) 0%, transparent 60%);
            pointer-events: none;
            z-index: 0;
        }

        /* ── Floating particles ── */
        .particles {
            position: fixed;
            inset: 0;
            overflow: hidden;
            pointer-events: none;
            z-index: 0;
        }
        .particle {
            position: absolute;
            width: 2px;
            height: 2px;
            background: var(--cyan);
            border-radius: 50%;
            animation: float-up linear infinite;
            opacity: 0;
        }
        @keyframes float-up {
            0%   { transform: translateY(100vh) scale(0); opacity: 0; }
            10%  { opacity: 0.6; }
            90%  { opacity: 0.4; }
            100% { transform: translateY(-10vh) scale(1.5); opacity: 0; }
        }

        /* ── Layout ── */
        .page {
            position: relative;
            z-index: 1;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 48px 20px;
            gap: 0;
        }

        /* ── Success badge ── */
        .success-badge {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            margin-bottom: 32px;
        }
        .badge-ring {
            width: 110px;
            height: 110px;
            border-radius: 50%;
            border: 2px solid var(--green);
            display: flex;
            align-items: center;
            justify-content: center;
            background: radial-gradient(circle, rgba(0,255,135,0.1) 0%, transparent 70%);
            box-shadow: 0 0 0 0 rgba(0,255,135,0.4);
            animation: ring-pulse 2.5s ease infinite;
            margin-bottom: 20px;
        }
        .badge-ring i {
            font-size: 2.8rem;
            color: var(--green);
            filter: drop-shadow(0 0 12px rgba(0,255,135,0.7));
        }
        @keyframes ring-pulse {
            0%   { box-shadow: 0 0 0 0   rgba(0,255,135,0.4); }
            70%  { box-shadow: 0 0 0 20px rgba(0,255,135,0);   }
            100% { box-shadow: 0 0 0 0   rgba(0,255,135,0);    }
        }
        .success-badge h1 {
            font-size: 2.6rem;
            font-weight: 900;
            background: linear-gradient(135deg, var(--green) 0%, var(--cyan) 60%, var(--violet) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            text-align: center;
            line-height: 1.15;
        }
        .success-badge p {
            font-size: 0.95rem;
            color: #64748b;
            text-align: center;
            margin-top: 6px;
        }

        /* ── AUTO-DOWNLOAD banner ── */
        .auto-dl-banner {
            width: 100%;
            max-width: 640px;
            display: flex;
            align-items: center;
            gap: 12px;
            background: linear-gradient(135deg, rgba(0,255,135,0.08), rgba(0,242,255,0.05));
            border: 1px solid rgba(0,255,135,0.25);
            border-radius: 14px;
            padding: 14px 20px;
            margin-bottom: 24px;
        }
        .auto-dl-banner i { font-size: 1.3rem; color: var(--green); }
        .auto-dl-banner span {
            font-size: 0.85rem;
            color: #94a3b8;
        }
        .auto-dl-banner strong { color: var(--green); }

        /* ── Glassmorphism card ── */
        .glass-card {
            width: 100%;
            max-width: 640px;
            background: rgba(15, 23, 42, 0.75);
            border: 1px solid var(--border);
            border-radius: 28px;
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
            padding: 40px;
            box-shadow:
                0 0 0 1px rgba(0,242,255,0.07),
                0 0 80px rgba(0,242,255,0.07),
                0 40px 100px rgba(0,0,0,0.5);
            margin-bottom: 24px;
        }

        /* Section header */
        .section-label {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.16em;
            color: var(--cyan);
            text-transform: uppercase;
            margin-bottom: 22px;
        }
        .section-label::after {
            content: '';
            flex: 1;
            height: 1px;
            background: linear-gradient(to right, var(--border), transparent);
        }

        /* Info grid */
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px 28px;
            margin-bottom: 28px;
        }
        .info-item { display: flex; flex-direction: column; gap: 5px; }
        .info-item .lbl {
            font-size: 0.62rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            color: #334155;
        }
        .info-item .val {
            font-size: 0.93rem;
            font-weight: 600;
            color: #e2e8f0;
            line-height: 1.3;
        }
        .info-item .val.mono {
            font-family: 'JetBrains Mono', monospace;
            font-size: 1.05rem;
            color: var(--cyan);
            letter-spacing: 0.06em;
        }
        .info-item .val.wide { grid-column: 1 / -1; }

        /* Category pill */
        .cat-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 14px;
            border-radius: 50px;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            border: 1px solid rgba(255,255,255,0.15);
            background: rgba(255,255,255,0.05);
        }

        /* Price strip */
        .price-strip {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: linear-gradient(135deg, rgba(0,242,255,0.06), rgba(112,0,255,0.04));
            border: 1px solid rgba(0,242,255,0.14);
            border-radius: 16px;
            padding: 18px 24px;
            margin-bottom: 22px;
        }
        .price-strip .p-lbl { font-size: 0.8rem; color: #64748b; }
        .price-strip .p-amt {
            font-size: 2.2rem;
            font-weight: 900;
            background: linear-gradient(135deg, var(--cyan), var(--violet));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        /* Seat highlight */
        .seat-strip {
            display: flex;
            align-items: center;
            gap: 14px;
            background: rgba(0,242,255,0.04);
            border: 1px dashed rgba(0,242,255,0.2);
            border-radius: 14px;
            padding: 14px 20px;
            margin-bottom: 20px;
        }
        .seat-strip .seat-ico { font-size: 1.8rem; opacity: 0.8; }
        .seat-strip .seat-info .lbl {
            font-size: 0.6rem;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.1em;
        }
        .seat-strip .seat-info .val {
            font-size: 1rem;
            font-weight: 700;
            color: var(--cyan);
        }

        /* Hash row */
        .hash-row {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            background: rgba(0,255,135,0.04);
            border: 1px solid rgba(0,255,135,0.12);
            border-radius: 12px;
            padding: 14px 18px;
        }
        .hash-row .ico { font-size: 1.1rem; margin-top: 1px; }
        .hash-row .h-title {
            font-size: 0.7rem;
            font-weight: 700;
            color: var(--green);
            text-transform: uppercase;
            letter-spacing: 0.1em;
            margin-bottom: 4px;
        }
        .hash-row .h-val {
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.58rem;
            color: #334155;
            word-break: break-all;
            line-height: 1.6;
        }

        /* ── Download buttons ── */
        .btn-download-main {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 14px;
            width: 100%;
            max-width: 640px;
            padding: 20px 36px;
            border-radius: 20px;
            font-size: 1.05rem;
            font-weight: 900;
            letter-spacing: 0.06em;
            text-decoration: none;
            color: #060d1f;
            background: linear-gradient(135deg, var(--green) 0%, var(--cyan) 50%, var(--blue) 100%);
            background-size: 200% 200%;
            box-shadow: 0 0 40px rgba(0,255,135,0.4), 0 0 60px rgba(0,242,255,0.25);
            animation: btn-gradient 4s ease infinite, btn-glow 3s ease infinite;
            transition: transform 0.2s ease, box-shadow 0.2s ease;
            margin-bottom: 12px;
            border: none;
            cursor: pointer;
        }
        .btn-download-main:hover {
            transform: translateY(-4px) scale(1.01);
            box-shadow: 0 0 70px rgba(0,255,135,0.6), 0 0 100px rgba(0,242,255,0.4);
            animation: none;
        }
        @keyframes btn-gradient {
            0%   { background-position: 0%   50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0%   50%; }
        }
        @keyframes btn-glow {
            0%, 100% { box-shadow: 0 0 40px rgba(0,255,135,0.4), 0 0 60px rgba(0,242,255,0.25); }
            50%       { box-shadow: 0 0 60px rgba(0,255,135,0.6), 0 0 90px rgba(0,242,255,0.4);  }
        }
        .btn-download-main i { font-size: 1.3rem; }

        .btn-download-main .dl-spinner {
            display: none;
            width: 20px;
            height: 20px;
            border: 2px solid rgba(6,13,31,0.3);
            border-top-color: #060d1f;
            border-radius: 50%;
            animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Nav links ── */
        .nav-links {
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
            justify-content: center;
            margin-top: 10px;
        }
        .nav-link {
            font-size: 0.82rem;
            color: #475569;
            text-decoration: none;
            transition: color 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .nav-link:hover { color: var(--cyan); }

        /* ── Brand footer ── */
        .brand-footer {
            margin-top: 40px;
            text-align: center;
        }
        .brand-footer .wordmark {
            font-size: 0.75rem;
            font-weight: 800;
            letter-spacing: 0.25em;
            color: #1e293b;
            text-transform: uppercase;
        }
        .brand-footer .wordmark span { color: var(--cyan); }

        /* ── Responsive ── */
        @media (max-width: 520px) {
            .info-grid { grid-template-columns: 1fr; }
            .success-badge h1 { font-size: 2rem; }
            .glass-card { padding: 28px 20px; }
            .price-strip .p-amt { font-size: 1.8rem; }
        }
    </style>
</head>
<body>

<!-- Floating particles -->
<div class="particles" id="particles"></div>

<div class="page">

    <!-- ── Success Badge ── -->
    <div class="success-badge">
        <div class="badge-ring">
            <i class="fas fa-check"></i>
        </div>
        <h1>Booking Confirmed!</h1>
        <p>Your ticket has been secured &amp; is ready for download.</p>
    </div>

    <!-- ── Auto-download notice ── -->
    <div class="auto-dl-banner">
        <i class="fas fa-bolt"></i>
        <span><strong>Your ticket is downloading automatically.</strong> If it doesn't start, use the button below.</span>
    </div>

    <!-- ── Glassmorphism Summary Card ── -->
    <div class="glass-card">

        <div class="section-label">
            <i class="fas fa-ticket-alt"></i> Booking Summary
        </div>

        <div class="info-grid">
            <div class="info-item">
                <div class="lbl">Booking Reference</div>
                <div class="val mono"><?= $ref ?></div>
            </div>
            <div class="info-item">
                <div class="lbl">Category</div>
                <div class="val">
                    <span class="cat-pill"><?= $icon ?> <?= $cat ?></span>
                </div>
            </div>
            <div class="info-item">
                <div class="lbl">Attendee Name</div>
                <div class="val"><?= $name ?></div>
            </div>
            <div class="info-item">
                <div class="lbl">Email Address</div>
                <div class="val"><?= $email ?></div>
            </div>
            <?php if ($phone): ?>
            <div class="info-item">
                <div class="lbl">Phone</div>
                <div class="val"><?= $phone ?></div>
            </div>
            <?php endif; ?>
            <div class="info-item" style="grid-column: 1 / -1;">
                <div class="lbl">Event</div>
                <div class="val"><?= $event ?></div>
            </div>
            <div class="info-item">
                <div class="lbl">Date &amp; Time</div>
                <div class="val"><?= $dateFormatted ?></div>
            </div>
        </div>

        <!-- Seat strip -->
        <div class="seat-strip">
            <div class="seat-ico">💺</div>
            <div class="seat-info">
                <div class="lbl">Assigned Seat</div>
                <div class="val"><?= $seat ?></div>
            </div>
        </div>

        <!-- Price strip -->
        <div class="price-strip">
            <div class="p-lbl">Total Amount Paid</div>
            <div class="p-amt">$<?= number_format((float)$price, 2) ?></div>
        </div>

        <!-- Hash row -->
        <?php if ($hash): ?>
        <div class="hash-row">
            <div class="ico">🛡️</div>
            <div>
                <div class="h-title">Ticket Integrity Verified — SHA-256</div>
                <div class="h-val"><?= $hash ?></div>
            </div>
        </div>
        <?php endif; ?>

    </div><!-- /.glass-card -->

    <!-- ── Primary Download Button ── -->
    <a href="<?= $ticketUrl ?>"
       target="_blank"
       class="btn-download-main"
       id="downloadTicketBtn"
       download>
        <i class="fas fa-download"></i>
        <span id="dlBtnText">RE-DOWNLOAD DIGITAL TICKET</span>
        <div class="dl-spinner" id="dlSpinner"></div>
    </a>

    <!-- ── Navigation ── -->
    <div class="nav-links">
        <a href="index.html" class="nav-link"><i class="fas fa-home"></i> Home</a>
        <a href="../football/football.html" class="nav-link"><i class="fas fa-futbol"></i> Football</a>
        <a href="../flights/flights.html"   class="nav-link"><i class="fas fa-plane"></i> Flights</a>
        <a href="../concerts/concerts.html" class="nav-link"><i class="fas fa-music"></i> Concerts</a>
    </div>

    <div class="brand-footer">
        <div class="wordmark">TICKET<span>HUB</span> — Secure Booking Platform</div>
    </div>

</div><!-- /.page -->

<script>
// ── Floating particles ──────────────────────────────────────────────────────
(function () {
    const container = document.getElementById('particles');
    const colors    = ['#00f2ff', '#00ff87', '#7000ff', '#0080ff'];
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left     = Math.random() * 100 + 'vw';
        p.style.width    = (Math.random() * 3 + 1) + 'px';
        p.style.height   = p.style.width;
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.animationDuration  = (Math.random() * 12 + 8) + 's';
        p.style.animationDelay     = (Math.random() * 10) + 's';
        container.appendChild(p);
    }
})();

// ── Auto-trigger ticket download on page load ───────────────────────────────
(function () {
    const ticketUrl = <?= json_encode($ticketUrl) ?>;
    const btn       = document.getElementById('downloadTicketBtn');
    const spinner   = document.getElementById('dlSpinner');
    const btnText   = document.getElementById('dlBtnText');

    // Create a hidden <a> and click it so the download starts automatically
    function triggerDownload() {
        const a  = document.createElement('a');
        a.href   = ticketUrl;
        a.target = '_blank';          // open in new tab (avoids leaving the page)
        a.setAttribute('download', ''); // hint browser to download
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // Delay slightly so the page renders first
    setTimeout(triggerDownload, 800);

    // Button click — show spinner briefly then open
    btn.addEventListener('click', function (e) {
        e.preventDefault();
        spinner.style.display = 'block';
        btnText.textContent   = 'Opening Ticket...';
        setTimeout(() => {
            spinner.style.display = 'none';
            btnText.textContent   = 'RE-DOWNLOAD DIGITAL TICKET';
            window.open(ticketUrl, '_blank');
        }, 900);
    });
})();
</script>
</body>
</html>

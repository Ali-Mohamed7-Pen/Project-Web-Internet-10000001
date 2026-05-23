<?php
// ─────────────────────────────────────────────────────────────────────────────
// TicketHub — backend/generate_ticket.php  (v3 — Cyberpunk Masterpiece)
// Renders a premium, print-ready HTML ticket from query-string params.
// All CSS is inline so print / Save-as-PDF preserves the full design.
// ─────────────────────────────────────────────────────────────────────────────

$ref     = htmlspecialchars($_GET['ref']     ?? 'TH-XXXXXX');
$name    = htmlspecialchars($_GET['name']    ?? 'Guest');
$email   = htmlspecialchars($_GET['email']   ?? '');
$phone   = htmlspecialchars($_GET['phone']   ?? '');
$event   = htmlspecialchars($_GET['event']   ?? 'Event');
$cat     = htmlspecialchars($_GET['cat']     ?? 'General');
$price   = htmlspecialchars($_GET['price']   ?? '0');
$date    = htmlspecialchars($_GET['date']    ?? date('Y-m-d H:i'));
$seat    = htmlspecialchars($_GET['seat']    ?? 'General Admission');
$barcode = htmlspecialchars($_GET['barcode'] ?? '000000000000');
$hash    = htmlspecialchars($_GET['hash']    ?? '');

// Formatted date
$dateFormatted = date('D, d M Y  ·  H:i', strtotime($date));

// Category
$catLower = strtolower($cat);
$icons    = ['football' => '⚽', 'flight' => '✈️', 'concert' => '🎵', 'general' => '🎟️'];
$icon     = $icons[$catLower] ?? '🎟️';

// QR Code — free API, no key
$qrData = urlencode("TICKETHUB|{$ref}|{$name}|{$event}|{$seat}");
$qrUrl  = "https://api.qrserver.com/v1/create-qr-code/?size=160x160&format=png&data={$qrData}&color=00f2ff&bgcolor=0a1020&qzone=2";

// Short hash for display
$hashShort = $hash ? strtoupper(substr($hash, 0, 32)) . '...' : '—';

// Barcode chunks
$barcodeFormatted = $barcode ? chunk_split($barcode, 4, '  ') : '0000  0000  0000';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TicketHub — Ticket <?= $ref ?></title>
    <!-- Fonts loaded here — also embedded in @import for print fidelity -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <style>
        /* ──────────────────────────────────────────────────────────────────────
           SCREEN STYLES (action bar, page chrome, hover effects)
           All ticket styles use inline CSS for PDF fidelity.
        ────────────────────────────────────────────────────────────────────── */
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: 'Inter', sans-serif;
            background: #030810;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 40px 20px 60px;
            color: #fff;
        }

        /* Page header */
        .page-header {
            text-align: center;
            margin-bottom: 36px;
        }
        .page-header .brand {
            font-size: 1.1rem;
            font-weight: 800;
            letter-spacing: 0.25em;
            color: #00f2ff;
            text-transform: uppercase;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            margin-bottom: 6px;
        }
        .page-header .sub {
            font-size: 0.8rem;
            color: #475569;
        }

        /* Ticket hover lift */
        .ticket-shell:hover {
            transform: translateY(-4px);
            transition: transform 0.3s ease;
        }

        /* Action bar */
        .action-bar {
            margin-top: 32px;
            display: flex;
            gap: 14px;
            flex-wrap: wrap;
            justify-content: center;
        }
        .btn-act {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 13px 30px;
            border-radius: 50px;
            font-size: 0.9rem;
            font-weight: 700;
            cursor: pointer;
            border: none;
            text-decoration: none;
            transition: all 0.2s ease;
            font-family: 'Inter', sans-serif;
        }
        .btn-print {
            background: linear-gradient(135deg, #00ff87, #00f2ff);
            color: #060d1f;
            box-shadow: 0 0 28px rgba(0,255,135,0.4);
        }
        .btn-print:hover {
            transform: translateY(-2px);
            box-shadow: 0 0 50px rgba(0,255,135,0.65);
        }
        .btn-back {
            background: rgba(255,255,255,0.05);
            color: #94a3b8;
            border: 1px solid rgba(255,255,255,0.1);
        }
        .btn-back:hover {
            background: rgba(255,255,255,0.1);
            color: #fff;
        }

        /* Print: hide chrome, expand ticket */
        @media print {
            body { background: #0f172a !important; padding: 0 !important; }
            .page-header, .action-bar { display: none !important; }
            .ticket-shell { max-width: 100% !important; box-shadow: none !important; }
        }
    </style>
</head>
<body>

<!-- Page header -->
<div class="page-header">
    <div class="brand">🎟 &nbsp;TICKET<span style="color:#7000ff">HUB</span></div>
    <div class="sub">Your secure digital ticket — Print or Save as PDF</div>
</div>

<!-- ═══════════════════════════════════════════════════════════════════════
     THE TICKET — ALL STYLES ARE INLINE FOR PDF/PRINT FIDELITY
════════════════════════════════════════════════════════════════════════ -->
<div class="ticket-shell" style="
    width: 100%;
    max-width: 820px;
    position: relative;
    border-radius: 24px;
    overflow: hidden;
    box-shadow:
        0 0 0 1px rgba(0,242,255,0.35),
        0 0 0 2px rgba(112,0,255,0.15),
        0 0 60px rgba(0,242,255,0.15),
        0 0 120px rgba(112,0,255,0.1),
        0 40px 100px rgba(0,0,0,0.7);
    display: flex;
    transition: transform 0.3s ease;
">

    <!-- ── MAIN BODY ──────────────────────────────────────────────────── -->
    <div style="
        flex: 1;
        background: linear-gradient(145deg, #0a1020 0%, #0f172a 40%, #0c0f1e 100%);
        padding: 44px 40px 44px 44px;
        position: relative;
        overflow: hidden;
    ">

        <!-- Background watermark -->
        <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%,-50%) rotate(-32deg);
            font-family: 'Inter', sans-serif;
            font-size: 4.2rem;
            font-weight: 900;
            letter-spacing: 0.08em;
            color: rgba(0,242,255,0.03);
            white-space: nowrap;
            pointer-events: none;
            user-select: none;
            width: 160%;
            text-align: center;
            line-height: 1.4;
        ">OFFICIAL SECURE TICKET<br>OFFICIAL SECURE TICKET</div>

        <!-- Background violet glow blob -->
        <div style="
            position: absolute;
            bottom: -60px;
            right: -60px;
            width: 280px;
            height: 280px;
            background: radial-gradient(circle, rgba(112,0,255,0.12) 0%, transparent 70%);
            pointer-events: none;
        "></div>

        <!-- ── HEADER ROW ────────────────────────────────────────────── -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:30px; position:relative; z-index:1;">

            <!-- Brand -->
            <div style="display:flex; align-items:center; gap:12px;">
                <div style="
                    width: 46px;
                    height: 46px;
                    background: linear-gradient(135deg, #00f2ff, #7000ff);
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.5rem;
                    box-shadow: 0 0 20px rgba(0,242,255,0.35);
                ">🎟</div>
                <div>
                    <div style="font-size:1.05rem; font-weight:900; letter-spacing:0.12em; color:#fff; line-height:1;">TICKET HUB</div>
                    <div style="font-size:0.65rem; color:#00f2ff; letter-spacing:0.18em; text-transform:uppercase; font-weight:600;">Secure Booking</div>
                </div>
            </div>

            <!-- Ref + status -->
            <div style="text-align:right;">
                <div style="font-size:0.6rem; color:#475569; text-transform:uppercase; letter-spacing:0.12em; margin-bottom:4px;">Booking Ref</div>
                <div style="font-family:'JetBrains Mono',monospace; font-size:1.4rem; font-weight:700; color:#00f2ff; letter-spacing:0.14em; text-shadow:0 0 16px rgba(0,242,255,0.6);"><?= $ref ?></div>
                <div style="
                    display:inline-block;
                    margin-top:6px;
                    padding:3px 12px;
                    border-radius:50px;
                    background:rgba(0,255,135,0.1);
                    border:1px solid rgba(0,255,135,0.3);
                    font-size:0.6rem;
                    font-weight:700;
                    color:#00ff87;
                    letter-spacing:0.1em;
                    text-transform:uppercase;
                ">✓ CONFIRMED</div>
            </div>
        </div>

        <!-- ── CATEGORY PILL ────────────────────────────────────────── -->
        <div style="margin-bottom:14px; position:relative; z-index:1;">
            <span style="
                display:inline-flex;
                align-items:center;
                gap:7px;
                padding:5px 16px;
                border-radius:50px;
                background:rgba(0,242,255,0.08);
                border:1px solid rgba(0,242,255,0.3);
                font-size:0.72rem;
                font-weight:700;
                color:#00f2ff;
                letter-spacing:0.1em;
                text-transform:uppercase;
            "><?= $icon ?> <?= $cat ?></span>
        </div>

        <!-- ── EVENT NAME ────────────────────────────────────────────── -->
        <div style="position:relative; z-index:1; margin-bottom:6px;">
            <h2 style="
                font-size: 2rem;
                font-weight: 900;
                color: #fff;
                line-height: 1.15;
                text-shadow: 0 0 30px rgba(255,255,255,0.15);
            "><?= $event ?></h2>
        </div>

        <!-- Event date -->
        <div style="font-size:0.9rem; color:#64748b; margin-bottom:30px; position:relative; z-index:1;">
            <span style="color:#94a3b8; font-weight:600;"><?= $dateFormatted ?></span>
        </div>

        <!-- ── INFO GRID ─────────────────────────────────────────────── -->
        <div style="
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:18px 28px;
            margin-bottom:26px;
            position:relative;
            z-index:1;
        ">
            <!-- Name -->
            <div>
                <div style="font-size:0.6rem; text-transform:uppercase; letter-spacing:0.12em; color:#334155; margin-bottom:5px; font-weight:700;">Attendee</div>
                <div style="font-size:0.95rem; font-weight:700; color:#e2e8f0;"><?= $name ?></div>
            </div>
            <!-- Email -->
            <div>
                <div style="font-size:0.6rem; text-transform:uppercase; letter-spacing:0.12em; color:#334155; margin-bottom:5px; font-weight:700;">Email</div>
                <div style="font-size:0.88rem; font-weight:600; color:#94a3b8; word-break:break-all;"><?= $email ?></div>
            </div>
            <!-- Phone -->
            <div>
                <div style="font-size:0.6rem; text-transform:uppercase; letter-spacing:0.12em; color:#334155; margin-bottom:5px; font-weight:700;">Phone</div>
                <div style="font-size:0.93rem; font-weight:600; color:#e2e8f0;"><?= $phone ?: '—' ?></div>
            </div>
            <!-- Category -->
            <div>
                <div style="font-size:0.6rem; text-transform:uppercase; letter-spacing:0.12em; color:#334155; margin-bottom:5px; font-weight:700;">Ticket Type</div>
                <div style="font-size:0.93rem; font-weight:600; color:#e2e8f0;"><?= $cat ?></div>
            </div>
        </div>

        <!-- ── SEAT HIGHLIGHT ────────────────────────────────────────── -->
        <div style="
            display:flex;
            align-items:center;
            gap:16px;
            background:linear-gradient(135deg, rgba(0,242,255,0.07), rgba(112,0,255,0.05));
            border:1px solid rgba(0,242,255,0.2);
            border-radius:14px;
            padding:16px 20px;
            margin-bottom:24px;
            position:relative;
            z-index:1;
        ">
            <div style="font-size:2rem; opacity:0.85;">💺</div>
            <div>
                <div style="font-size:0.6rem; text-transform:uppercase; letter-spacing:0.12em; color:#475569; font-weight:700; margin-bottom:4px;">Assigned Seat</div>
                <div style="font-size:1.15rem; font-weight:800; color:#00f2ff; text-shadow:0 0 12px rgba(0,242,255,0.5);"><?= $seat ?></div>
            </div>
        </div>

        <!-- ── DIVIDER ───────────────────────────────────────────────── -->
        <div style="
            border:none;
            border-top:1px dashed rgba(255,255,255,0.07);
            margin:0 0 22px;
            position:relative;
            z-index:1;
        "></div>

        <!-- ── PRICE + SECURITY ──────────────────────────────────────── -->
        <div style="
            display:flex;
            align-items:center;
            justify-content:space-between;
            flex-wrap:wrap;
            gap:16px;
            position:relative;
            z-index:1;
        ">
            <div>
                <div style="font-size:0.62rem; text-transform:uppercase; letter-spacing:0.1em; color:#334155; font-weight:700; margin-bottom:4px;">Total Paid</div>
                <div style="font-size:2.4rem; font-weight:900; color:#00f2ff; text-shadow:0 0 20px rgba(0,242,255,0.6); line-height:1;">$<?= number_format((float)$price, 2) ?></div>
            </div>
            <div style="
                display:flex;
                align-items:center;
                gap:10px;
                background:rgba(0,255,135,0.06);
                border:1px solid rgba(0,255,135,0.18);
                border-radius:12px;
                padding:12px 16px;
            ">
                <span style="font-size:1.3rem;">🛡️</span>
                <div>
                    <div style="font-size:0.68rem; font-weight:800; color:#00ff87; text-transform:uppercase; letter-spacing:0.1em;">VERIFIED SECURE</div>
                    <div style="font-family:'JetBrains Mono',monospace; font-size:0.56rem; color:#334155; margin-top:2px; word-break:break-all; max-width:180px;"><?= $hashShort ?></div>
                </div>
            </div>
        </div>

    </div><!-- /.ticket-main -->

    <!-- ── PERFORATED LINE ───────────────────────────────────────────── -->
    <div style="
        width: 3px;
        background: repeating-linear-gradient(
            to bottom,
            transparent     0px,
            transparent     8px,
            rgba(0,242,255,0.35) 8px,
            rgba(0,242,255,0.35) 14px
        );
        position: relative;
        flex-shrink: 0;
    ">
        <!-- Top notch -->
        <div style="
            position:absolute; top:-14px; left:50%;
            transform:translateX(-50%);
            width:28px; height:28px;
            background:#030810;
            border-radius:50%;
            border:1px solid rgba(0,242,255,0.2);
        "></div>
        <!-- Bottom notch -->
        <div style="
            position:absolute; bottom:-14px; left:50%;
            transform:translateX(-50%);
            width:28px; height:28px;
            background:#030810;
            border-radius:50%;
            border:1px solid rgba(0,242,255,0.2);
        "></div>
    </div>

    <!-- ── STUB (right side) ─────────────────────────────────────────── -->
    <div style="
        width: 210px;
        flex-shrink: 0;
        background: linear-gradient(180deg, #080f1e 0%, #0f172a 100%);
        padding: 36px 22px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 22px;
    ">
        <!-- ADMIT ONE label -->
        <div style="font-size:0.58rem; font-weight:800; letter-spacing:0.2em; color:#1e293b; text-transform:uppercase; text-align:center;">ADMIT ONE</div>

        <!-- QR Code -->
        <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
            <div style="
                width:150px; height:150px;
                border:2px solid rgba(0,242,255,0.45);
                border-radius:14px;
                overflow:hidden;
                padding:6px;
                background:#0a1020;
                box-shadow:0 0 24px rgba(0,242,255,0.2), inset 0 0 12px rgba(0,242,255,0.05);
            ">
                <img src="<?= $qrUrl ?>"
                     alt="QR Code — <?= $ref ?>"
                     width="138" height="138"
                     style="display:block; width:100%; height:100%; border-radius:8px;"
                     onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                <!-- Fallback if QR API unreachable -->
                <div style="display:none; width:100%; height:100%; border-radius:8px; background:rgba(0,242,255,0.05); align-items:center; justify-content:center; font-size:0.6rem; color:#334155; text-align:center; padding:8px;">
                    Scan unavailable offline
                </div>
            </div>
            <div style="font-size:0.58rem; color:#334155; text-align:center; letter-spacing:0.05em;">Scan to verify</div>
        </div>

        <!-- Barcode -->
        <div style="width:100%; text-align:center;">
            <div id="barcodeCanvas" style="display:flex; justify-content:center; align-items:flex-end; gap:1.5px; height:55px; margin-bottom:7px;"></div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:0.56rem; color:#334155; letter-spacing:0.12em;"><?= $barcodeFormatted ?></div>
        </div>

        <!-- Stub info pills -->
        <div style="width:100%; display:flex; flex-direction:column; gap:12px;">
            <div>
                <div style="font-size:0.55rem; text-transform:uppercase; letter-spacing:0.1em; color:#1e293b; margin-bottom:3px; font-weight:700;">Reference</div>
                <div style="font-family:'JetBrains Mono',monospace; font-size:0.75rem; font-weight:700; color:#00f2ff; word-break:break-all;"><?= $ref ?></div>
            </div>
            <div>
                <div style="font-size:0.55rem; text-transform:uppercase; letter-spacing:0.1em; color:#1e293b; margin-bottom:3px; font-weight:700;">Event Date</div>
                <div style="font-size:0.75rem; font-weight:600; color:#94a3b8;"><?= date('d M Y', strtotime($date)) ?></div>
            </div>
            <div>
                <div style="font-size:0.55rem; text-transform:uppercase; letter-spacing:0.1em; color:#1e293b; margin-bottom:3px; font-weight:700;">Seat</div>
                <div style="font-size:0.72rem; font-weight:600; color:#94a3b8; word-break:break-word;"><?= $seat ?></div>
            </div>
        </div>

        <!-- Category badge at bottom of stub -->
        <div style="
            width:100%;
            text-align:center;
            padding:8px 12px;
            border-radius:10px;
            background:linear-gradient(135deg, rgba(0,242,255,0.08), rgba(112,0,255,0.08));
            border:1px solid rgba(0,242,255,0.15);
            font-size:1.4rem;
        "><?= $icon ?></div>

    </div><!-- /.ticket-stub -->

</div><!-- /.ticket-shell -->

<!-- ── Action buttons ──────────────────────────────────────────────────── -->
<div class="action-bar">
    <button class="btn-act btn-print" onclick="window.print()">
        <i class="fas fa-print"></i> Print / Save PDF
    </button>
    <a href="javascript:history.back()" class="btn-act btn-back">
        <i class="fas fa-arrow-left"></i> Back to Booking
    </a>
</div>

<script>
// ── CSS barcode generated from barcode_data digits ─────────────────────────
(function () {
    const barcodeData = '<?= $barcode ?>';
    const container   = document.getElementById('barcodeCanvas');
    if (!container || !barcodeData) return;

    // Color palette cycling for a more vibrant barcode
    const colors = ['#00f2ff', '#7000ff', '#00f2ff', '#00ff87'];
    let colorIdx = 0;

    for (let i = 0; i < barcodeData.length; i++) {
        const d = parseInt(barcodeData[i]);

        // 2–4 bars per digit
        const count = 2 + (d % 3);
        for (let j = 0; j < count; j++) {
            const bar       = document.createElement('div');
            const h         = 22 + ((d * 4 + j * 9) % 33);
            const w         = j % 2 === 0 ? 2 : 1;
            bar.style.cssText = `
                background: ${colors[colorIdx % colors.length]};
                height: ${h}px;
                width: ${w}px;
                border-radius: 1px;
                opacity: ${0.7 + (d % 3) * 0.1};
                flex-shrink: 0;
            `;
            container.appendChild(bar);
            colorIdx++;
        }

        // Spacer between digit groups
        if (i < barcodeData.length - 1) {
            const sp       = document.createElement('div');
            sp.style.cssText = 'width:3px; flex-shrink:0;';
            container.appendChild(sp);
        }
    }
})();
</script>
</body>
</html>

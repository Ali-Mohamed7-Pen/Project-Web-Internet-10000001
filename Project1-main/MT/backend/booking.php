<?php

require_once __DIR__ . '/auth.php';

class Booking {
    private $db;

    public function __construct() {
        $this->db = getDB();
    }

    public function create($userId, $eventId, $type, $quantity = 1) {
        if (!$userId) {
            return ['success' => false, 'message' => 'You must be logged in to book.'];
        }

        $stmt = $this->db->prepare("SELECT * FROM events WHERE id = ? AND status = 'active'");
        $stmt->execute([$eventId]);
        $event = $stmt->fetch();

        if (!$event) {
            return ['success' => false, 'message' => 'Event not found or no longer available.'];
        }

        if ($event['available_seats'] < $quantity) {
            return ['success' => false, 'message' => 'Not enough seats available.'];
        }

        $totalPrice = $event['price'] * $quantity;

        try {
            $this->db->beginTransaction();

            $stmt = $this->db->prepare(
                "INSERT INTO bookings (user_id, event_id, type, quantity, total_price) VALUES (?, ?, ?, ?, ?)"
            );
            $stmt->execute([$userId, $eventId, $type, $quantity, $totalPrice]);
            $bookingId = $this->db->lastInsertId();

            $stmt = $this->db->prepare(
                "UPDATE events SET available_seats = available_seats - ? WHERE id = ?"
            );
            $stmt->execute([$quantity, $eventId]);

            $stmt = $this->db->prepare("SELECT available_seats FROM events WHERE id = ?");
            $stmt->execute([$eventId]);
            $updated = $stmt->fetch();
            if ($updated['available_seats'] <= 0) {
                $stmt = $this->db->prepare("UPDATE events SET status = 'sold_out' WHERE id = ?");
                $stmt->execute([$eventId]);
            }

            $this->db->commit();

            return [
                'success' => true,
                'message' => 'Booking confirmed!',
                'booking' => [
                    'id' => $bookingId,
                    'event' => $event['title'],
                    'type' => $type,
                    'quantity' => $quantity,
                    'total_price' => $totalPrice
                ]
            ];
        } catch (PDOException $e) {
            $this->db->rollBack();
            return ['success' => false, 'message' => 'Booking failed. Please try again.'];
        }
    }

    public function getUserBookings($userId) {
        $stmt = $this->db->prepare(
            "SELECT b.*, e.title, e.location, e.venue, e.event_date, e.price as unit_price
             FROM bookings b 
             JOIN events e ON b.event_id = e.id 
             WHERE b.user_id = ? 
             ORDER BY b.created_at DESC"
        );
        $stmt->execute([$userId]);
        return ['success' => true, 'bookings' => $stmt->fetchAll()];
    }

    public function cancel($bookingId, $userId) {
        $stmt = $this->db->prepare(
            "SELECT * FROM bookings WHERE id = ? AND user_id = ? AND booking_status = 'confirmed'"
        );
        $stmt->execute([$bookingId, $userId]);
        $booking = $stmt->fetch();

        if (!$booking) {
            return ['success' => false, 'message' => 'Booking not found or already cancelled.'];
        }

        try {
            $this->db->beginTransaction();

            $stmt = $this->db->prepare(
                "UPDATE bookings SET booking_status = 'cancelled', payment_status = 'refunded' WHERE id = ?"
            );
            $stmt->execute([$bookingId]);

            $stmt = $this->db->prepare(
                "UPDATE events SET available_seats = available_seats + ?, status = 'active' WHERE id = ?"
            );
            $stmt->execute([$booking['quantity'], $booking['event_id']]);

            $this->db->commit();
            return ['success' => true, 'message' => 'Booking cancelled and refund initiated.'];
        } catch (PDOException $e) {
            $this->db->rollBack();
            return ['success' => false, 'message' => 'Cancellation failed. Please try again.'];
        }
    }

    public function getEventsByType($type) {
        $query = "SELECT e.* FROM events e WHERE e.type = ? AND e.status = 'active' ORDER BY e.event_date ASC";
        $stmt = $this->db->prepare($query);
        $stmt->execute([$type]);
        $events = $stmt->fetchAll();

        foreach ($events as &$event) {
            switch ($type) {
                case 'football':
                    $s = $this->db->prepare("SELECT * FROM football_matches WHERE event_id = ?");
                    $s->execute([$event['id']]);
                    $event['details'] = $s->fetch();
                    break;
                case 'flight':
                    $s = $this->db->prepare("SELECT * FROM flights WHERE event_id = ?");
                    $s->execute([$event['id']]);
                    $event['details'] = $s->fetch();
                    break;
                case 'concert':
                    $s = $this->db->prepare("SELECT * FROM concerts WHERE event_id = ?");
                    $s->execute([$event['id']]);
                    $event['details'] = $s->fetch();
                    break;
            }
        }

        return ['success' => true, 'events' => $events];
    }

    public function getFeaturedEvents() {
        $stmt = $this->db->query(
            "SELECT * FROM events WHERE status = 'active' ORDER BY event_date ASC LIMIT 6"
        );
        return ['success' => true, 'events' => $stmt->fetchAll()];
    }

    public function search($keyword) {
        $stmt = $this->db->prepare(
            "SELECT * FROM events WHERE (title LIKE ? OR location LIKE ? OR venue LIKE ?) AND status = 'active' ORDER BY event_date ASC"
        );
        $search = "%{$keyword}%";
        $stmt->execute([$search, $search, $search]);
        return ['success' => true, 'events' => $stmt->fetchAll()];
    }
}

// ── Route all requests ────────────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST' || $_SERVER['REQUEST_METHOD'] === 'GET') {

    // Always output JSON
    header('Content-Type: application/json; charset=UTF-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: POST, GET, OPTIONS');

    $action = $_POST['action'] ?? $_GET['action'] ?? null;

    // ── No action provided → return service info (never a bare string) ──────────
    if (!$action) {
        echo json_encode([
            'success' => false,
            'message' => 'No action specified. Valid actions: book, process_booking, my_bookings, cancel, get_events, featured, search.',
            'service' => 'TicketHub Booking API'
        ]);
        exit;
    }

    $booking = new Booking();

    switch ($action) {

        // ── LEGACY: session-based booking (requires login + event_id) ──────────
        case 'book':
            if (!Auth::isLoggedIn()) {
                echo json_encode(['success' => false, 'message' => 'Please login first.']);
                break;
            }
            echo json_encode($booking->create(
                $_SESSION['user_id'],
                intval($_POST['event_id'] ?? 0),
                $_POST['type'] ?? '',
                intval($_POST['quantity'] ?? 1)
            ));
            break;

        // ── NEW: full ticket-order flow (no session required, proxies process_booking.php) ─
        case 'process_booking':
        case 'book_ticket':    // alias so older callers also work
            // Parse input
            $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
            if (stripos($contentType, 'application/json') !== false) {
                $input = json_decode(file_get_contents('php://input'), true) ?? [];
            } else {
                $input = $_POST;
            }

            $required = ['user_name', 'user_email', 'event_name', 'category', 'price', 'event_date'];
            foreach ($required as $field) {
                if (empty($input[$field])) {
                    echo json_encode(['success' => false, 'message' => "Missing field: $field"]);
                    exit;
                }
            }

            $uName  = trim(strip_tags($input['user_name']));
            $uEmail = trim(strip_tags($input['user_email']));
            $uPhone = trim(strip_tags($input['user_phone'] ?? ''));
            $evName = trim(strip_tags($input['event_name']));
            $cat    = trim(strip_tags($input['category']));
            $price  = floatval($input['price']);
            $evDate = trim($input['event_date']);

            // Generate seat
            $sections = ['A','B','C','D','E','VIP'];
            $seat = 'Section ' . $sections[array_rand($sections)]
                  . ' - Row ' . rand(1,20)
                  . ' - Seat ' . rand(1,30);

            // Generate booking_ref (TH- + 6 chars)
            $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            $suffix = '';
            for ($i = 0; $i < 6; $i++) $suffix .= $chars[random_int(0, strlen($chars)-1)];
            $ref = 'TH-' . $suffix;

            // 12-digit barcode
            $barcode = '';
            for ($i = 0; $i < 12; $i++) $barcode .= random_int(0,9);

            // SHA-256 security hash
            $hash = hash('sha256', "$uName|$uEmail|$uPhone|$evName|$cat|$price|$evDate|$seat|$ref");

            // Try DB save (silently falls back to mock)
            $saved = false;
            if (isset($this)) {} // suppress IDE warning
            try {
                require_once __DIR__ . '/db.php';
                $pdo  = getDB();
                $stmt = $pdo->prepare(
                    "INSERT INTO ticket_orders
                        (user_name,user_phone,user_email,event_name,category,price,event_date,seat_number,booking_ref,barcode_data,security_hash)
                     VALUES (?,?,?,?,?,?,?,?,?,?,?)"
                );
                $stmt->execute([$uName,$uPhone,$uEmail,$evName,$cat,$price,$evDate,$seat,$ref,$barcode,$hash]);
                $saved = true;
            } catch (Throwable $_e) {
                error_log('[TicketHub booking.php process_booking] DB: ' . $_e->getMessage());
            }

            // Build URLs
            $appUrl     = defined('APP_URL') ? APP_URL : 'http://localhost:8000/MT';
            $ticketUrl  = $appUrl . '/backend/generate_ticket.php'
                . '?ref='     . urlencode($ref)
                . '&name='    . urlencode($uName)
                . '&email='   . urlencode($uEmail)
                . '&phone='   . urlencode($uPhone)
                . '&event='   . urlencode($evName)
                . '&cat='     . urlencode($cat)
                . '&price='   . urlencode($price)
                . '&date='    . urlencode($evDate)
                . '&seat='    . urlencode($seat)
                . '&barcode=' . urlencode($barcode)
                . '&hash='    . urlencode($hash);

            $successUrl = $appUrl . '/frontend/home/success.php'
                . '?ref='     . urlencode($ref)
                . '&name='    . urlencode($uName)
                . '&email='   . urlencode($uEmail)
                . '&event='   . urlencode($evName)
                . '&cat='     . urlencode($cat)
                . '&price='   . urlencode($price)
                . '&date='    . urlencode($evDate)
                . '&seat='    . urlencode($seat)
                . '&barcode=' . urlencode($barcode)
                . '&hash='    . urlencode($hash);

            echo json_encode([
                'success'       => true,
                'mock'          => !$saved,
                'message'       => 'Booking confirmed!',
                'booking_ref'   => $ref,
                'seat_number'   => $seat,
                'barcode_data'  => $barcode,
                'security_hash' => $hash,
                'user_name'     => $uName,
                'user_email'    => $uEmail,
                'event_name'    => $evName,
                'event_date'    => $evDate,
                'price'         => $price,
                'category'      => $cat,
                'ticket_url'    => $ticketUrl,
                'success_url'   => $successUrl,
            ]);
            break;

        case 'my_bookings':
            if (!Auth::isLoggedIn()) {
                echo json_encode(['success' => false, 'message' => 'Please login first.']);
                break;
            }
            echo json_encode($booking->getUserBookings($_SESSION['user_id']));
            break;

        case 'cancel':
            if (!Auth::isLoggedIn()) {
                echo json_encode(['success' => false, 'message' => 'Please login first.']);
                break;
            }
            echo json_encode($booking->cancel(
                intval($_POST['booking_id'] ?? 0),
                $_SESSION['user_id']
            ));
            break;

        case 'get_events':
            echo json_encode($booking->getEventsByType($_GET['type'] ?? $_POST['type'] ?? ''));
            break;

        case 'featured':
            echo json_encode($booking->getFeaturedEvents());
            break;

        case 'search':
            echo json_encode($booking->search($_GET['q'] ?? $_POST['q'] ?? ''));
            break;

        default:
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => "Unknown action: '$action'. Valid: book, process_booking, my_bookings, cancel, get_events, featured, search."
            ]);
    }
    exit;
}

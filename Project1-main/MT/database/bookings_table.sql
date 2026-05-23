-- ═══════════════════════════════════════════════════════════════════════════════
-- TicketHub — database/bookings_table.sql
-- Phase 1: Complete bookings table creation script.
-- Run ONCE on a fresh database, or after schema.sql.
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS ticket_booking_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ticket_booking_db;

-- ── Main standalone ticket-order table ──────────────────────────────────────────
-- Used by process_booking.php for the full booking flow.
-- Does NOT depend on the users/events tables — self-contained.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ticket_orders (
    id            INT            AUTO_INCREMENT PRIMARY KEY,

    -- Customer identity
    user_name     VARCHAR(100)   NOT NULL,
    user_phone    VARCHAR(30)    NOT NULL,
    user_email    VARCHAR(150)   NOT NULL,

    -- Event details
    event_name    VARCHAR(255)   NOT NULL,
    category      VARCHAR(50)    NOT NULL        COMMENT 'football | flight | concert',
    price         DECIMAL(10,2)  NOT NULL,
    event_date    DATETIME       NOT NULL,

    -- Generated fields
    seat_number   VARCHAR(50)    NOT NULL        COMMENT 'e.g. Section A - Row 12 - Seat 7',
    booking_ref   VARCHAR(12)    NOT NULL UNIQUE COMMENT '8-char unique ref prefixed TH-',
    barcode_data  VARCHAR(12)    NOT NULL        COMMENT '12-digit numeric barcode string',
    security_hash VARCHAR(64)    NOT NULL        COMMENT 'SHA-256 of booking payload',

    -- Audit
    created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Unique index on booking_ref (collision guard) ───────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS idx_ticket_orders_ref ON ticket_orders (booking_ref);

-- ── Index on email for customer lookups ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_ticket_orders_email ON ticket_orders (user_email);

-- ── Index on event + date for reporting ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_ticket_orders_event ON ticket_orders (event_name, event_date);

-- ── Upgrade guard: add columns to existing bookings table if it exists ──────────
-- (Safe to run alongside bookings_upgrade.sql — uses IF NOT EXISTS guards)
ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS user_name     VARCHAR(100)   DEFAULT NULL  AFTER payment_status,
    ADD COLUMN IF NOT EXISTS user_phone    VARCHAR(30)    DEFAULT NULL  AFTER user_name,
    ADD COLUMN IF NOT EXISTS user_email    VARCHAR(150)   DEFAULT NULL  AFTER user_phone,
    ADD COLUMN IF NOT EXISTS event_name    VARCHAR(255)   DEFAULT NULL  AFTER user_email,
    ADD COLUMN IF NOT EXISTS category      VARCHAR(50)    DEFAULT NULL  AFTER event_name,
    ADD COLUMN IF NOT EXISTS price         DECIMAL(10,2)  DEFAULT NULL  AFTER category,
    ADD COLUMN IF NOT EXISTS event_date    DATETIME       DEFAULT NULL  AFTER price,
    ADD COLUMN IF NOT EXISTS seat_number   VARCHAR(50)    DEFAULT NULL  AFTER event_date,
    ADD COLUMN IF NOT EXISTS booking_ref   VARCHAR(12)    DEFAULT NULL  AFTER seat_number,
    ADD COLUMN IF NOT EXISTS barcode_data  VARCHAR(12)    DEFAULT NULL  AFTER booking_ref,
    ADD COLUMN IF NOT EXISTS security_hash VARCHAR(64)    DEFAULT NULL  AFTER barcode_data;

-- Unique index on bookings.booking_ref
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_ref ON bookings (booking_ref);

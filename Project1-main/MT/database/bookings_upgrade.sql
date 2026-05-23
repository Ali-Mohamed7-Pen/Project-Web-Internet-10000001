-- ─────────────────────────────────────────────────────────────────────────────
-- TicketHub — database/bookings_upgrade.sql
-- Run this AFTER schema.sql to add ticket-generation columns.
-- Safe to run multiple times (uses ALTER TABLE IF NOT EXISTS guard pattern).
-- ─────────────────────────────────────────────────────────────────────────────

USE ticket_booking_db;

-- Add new columns to the existing bookings table (safe: IF NOT EXISTS guards)
ALTER TABLE bookings
    ADD COLUMN IF NOT EXISTS user_name    VARCHAR(100)   DEFAULT NULL  AFTER payment_status,
    ADD COLUMN IF NOT EXISTS user_phone   VARCHAR(30)    DEFAULT NULL  AFTER user_name,
    ADD COLUMN IF NOT EXISTS user_email   VARCHAR(150)   DEFAULT NULL  AFTER user_phone,
    ADD COLUMN IF NOT EXISTS event_name   VARCHAR(255)   DEFAULT NULL  AFTER user_email,
    ADD COLUMN IF NOT EXISTS category     VARCHAR(50)    DEFAULT NULL  AFTER event_name,
    ADD COLUMN IF NOT EXISTS price        DECIMAL(10,2)  DEFAULT NULL  AFTER category,
    ADD COLUMN IF NOT EXISTS event_date   DATETIME       DEFAULT NULL  AFTER price,
    ADD COLUMN IF NOT EXISTS seat_number  VARCHAR(50)    DEFAULT NULL  AFTER event_date,
    ADD COLUMN IF NOT EXISTS booking_ref  VARCHAR(12)    DEFAULT NULL  AFTER seat_number,
    ADD COLUMN IF NOT EXISTS barcode_data VARCHAR(12)    DEFAULT NULL  AFTER booking_ref,
    ADD COLUMN IF NOT EXISTS security_hash VARCHAR(64)   DEFAULT NULL  AFTER barcode_data;

-- Unique index on booking_ref to prevent collisions
CREATE UNIQUE INDEX IF NOT EXISTS idx_booking_ref ON bookings (booking_ref);

-- ─────────────────────────────────────────────────────────────────────────────
-- Standalone ticket_orders table (used by the new booking flow when DB is live)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ticket_orders (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_name     VARCHAR(100)  NOT NULL,
    user_phone    VARCHAR(30)   NOT NULL,
    user_email    VARCHAR(150)  NOT NULL,
    event_name    VARCHAR(255)  NOT NULL,
    category      VARCHAR(50)   NOT NULL,
    price         DECIMAL(10,2) NOT NULL,
    event_date    DATETIME      NOT NULL,
    seat_number   VARCHAR(50)   NOT NULL,
    booking_ref   VARCHAR(12)   NOT NULL UNIQUE,
    barcode_data  VARCHAR(12)   NOT NULL,
    security_hash VARCHAR(64)   NOT NULL,
    created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

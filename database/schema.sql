-- ============================================================
--  Theatre Booking System — MariaDB Schema
--  Course CN6035 — Mobile & Distributed Systems
-- ============================================================

-- Re-runnable: drops & recreates everything for a clean, seeded database.
DROP DATABASE IF EXISTS theatre_booking;
CREATE DATABASE theatre_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE theatre_booking;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE users (
    user_id    INT          AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(150) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,          -- bcrypt hashed
    created_at DATETIME     DEFAULT CURRENT_TIMESTAMP
);

-- ── Theatres ─────────────────────────────────────────────────
CREATE TABLE theatres (
    theatre_id  INT          AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    location    VARCHAR(255) NOT NULL,
    description TEXT
);

-- ── Shows ────────────────────────────────────────────────────
CREATE TABLE shows (
    show_id     INT          AUTO_INCREMENT PRIMARY KEY,
    theatre_id  INT          NOT NULL,
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    duration    INT          NOT NULL,          -- minutes
    age_rating  VARCHAR(10)  DEFAULT 'ALL',
    poster_url  VARCHAR(500),                   -- show artwork / photo
    FOREIGN KEY (theatre_id) REFERENCES theatres(theatre_id) ON DELETE CASCADE
);

-- ── Showtimes ────────────────────────────────────────────────
CREATE TABLE showtimes (
    showtime_id  INT      AUTO_INCREMENT PRIMARY KEY,
    show_id      INT      NOT NULL,
    start_time   DATETIME NOT NULL,
    total_seats  INT      NOT NULL DEFAULT 100,
    FOREIGN KEY (show_id) REFERENCES shows(show_id) ON DELETE CASCADE
);

-- ── Seats ────────────────────────────────────────────────────
CREATE TABLE seats (
    seat_id     INT         AUTO_INCREMENT PRIMARY KEY,
    showtime_id INT         NOT NULL,
    seat_number VARCHAR(10) NOT NULL,           -- e.g. "A1", "B12"
    category    ENUM('standard','vip','balcony') DEFAULT 'standard',
    price       DECIMAL(6,2) NOT NULL,
    is_available TINYINT(1)  DEFAULT 1,
    FOREIGN KEY (showtime_id) REFERENCES showtimes(showtime_id) ON DELETE CASCADE,
    UNIQUE KEY uq_seat (showtime_id, seat_number)
);

-- ── Reservations ─────────────────────────────────────────────
CREATE TABLE reservations (
    reservation_id INT      AUTO_INCREMENT PRIMARY KEY,
    user_id        INT      NOT NULL,
    showtime_id    INT      NOT NULL,
    status         ENUM('confirmed','cancelled') DEFAULT 'confirmed',
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
    FOREIGN KEY (showtime_id) REFERENCES showtimes(showtime_id) ON DELETE CASCADE
);

-- ── Refresh Tokens ───────────────────────────────────────────
--  Long-lived refresh tokens so access tokens can stay short-lived and be
--  silently renewed. Rows are revocable (logout) and rotated on each use.
CREATE TABLE refresh_tokens (
    id         INT          AUTO_INCREMENT PRIMARY KEY,
    user_id    INT          NOT NULL,
    token      VARCHAR(512) NOT NULL,
    expires_at DATETIME     NOT NULL,
    created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY uq_refresh_token (token(255))
);

-- ── Reserved Seats (many-to-many) ────────────────────────────
CREATE TABLE reservation_seats (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    reservation_id INT NOT NULL,
    seat_id        INT NOT NULL,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE CASCADE,
    FOREIGN KEY (seat_id)        REFERENCES seats(seat_id)               ON DELETE CASCADE,
    UNIQUE KEY uq_res_seat (reservation_id, seat_id)
);

-- ── Sample Data ──────────────────────────────────────────────
INSERT INTO theatres (name, location, description) VALUES
('National Theatre',    'Athens, Syntagma',       'The oldest theatre in Greece.'),
('Odeon Theatre',       'Thessaloniki, Aristotelous', 'Premier venue in northern Greece.'),
('Olympia Theatre',     'Athens, Pireos St',       'Modern multi-stage performance hall.');

INSERT INTO shows (theatre_id, title, description, duration, age_rating, poster_url) VALUES
(1, 'Hamlet',            'Shakespeare''s timeless tragedy of revenge, madness and a haunted prince of Denmark.', 120, 'ALL', 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=600&q=80'),
(1, 'The Cherry Orchard','Chekhov''s bittersweet masterpiece on a family losing their beloved estate.',          110, 'ALL', 'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=600&q=80'),
(2, 'Medea',             'Euripides'' searing ancient Greek tragedy of love, betrayal and vengeance.',           100, '14+', 'https://images.unsplash.com/photo-1551269901-5c5e14c25df7?auto=format&fit=crop&w=600&q=80'),
(3, 'Chicago',           'The dazzling, award-winning Broadway musical of jazz, fame and scandal.',              150, '16+', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80'),
(2, 'Swan Lake',         'Tchaikovsky''s sublime ballet of love and enchantment, performed live.',               135, 'ALL', 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=600&q=80'),
(3, 'The Phantom of the Opera', 'A mysterious masked genius haunts the Paris Opera House in this grand spectacle.', 160, '12+', 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80');

INSERT INTO showtimes (show_id, start_time, total_seats) VALUES
(1, '2026-06-12 19:00:00', 50),
(1, '2026-06-13 19:00:00', 50),
(1, '2026-06-14 17:00:00', 50),
(2, '2026-06-15 18:30:00', 50),
(2, '2026-06-16 20:00:00', 50),
(3, '2026-06-18 21:00:00', 50),
(3, '2026-06-19 21:00:00', 50),
(4, '2026-06-20 20:30:00', 50),
(4, '2026-06-21 18:00:00', 50),
(5, '2026-06-22 19:30:00', 50),
(5, '2026-06-23 19:30:00', 50),
(6, '2026-06-25 20:00:00', 50),
(6, '2026-06-26 20:00:00', 50);

-- ── Auto-generate a 5×10 seat map (50 seats) for every showtime ──
--   Rows A–B = VIP (front), C–D = Standard, E = Balcony (back)
INSERT INTO seats (showtime_id, seat_number, category, price)
SELECT st.showtime_id,
       CONCAT(r.row_letter, n.num) AS seat_number,
       CASE WHEN r.row_letter IN ('A','B') THEN 'vip'
            WHEN r.row_letter  =  'E'       THEN 'balcony'
            ELSE 'standard' END               AS category,
       CASE WHEN r.row_letter IN ('A','B') THEN 35.00
            WHEN r.row_letter  =  'E'       THEN 15.00
            ELSE 22.00 END                    AS price
FROM showtimes st
CROSS JOIN (SELECT 'A' AS row_letter UNION SELECT 'B' UNION SELECT 'C'
            UNION SELECT 'D' UNION SELECT 'E') r
CROSS JOIN (SELECT 1 AS num UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5
            UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9 UNION SELECT 10) n;

-- Demo: mark a handful of seats as already taken so the map looks alive
UPDATE seats SET is_available = 0
WHERE seat_number IN ('A3','A4','B7','C5','C6','D1','E9','E10');

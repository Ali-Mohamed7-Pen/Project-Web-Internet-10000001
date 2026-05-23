CREATE DATABASE IF NOT EXISTS ticket_booking_db;
USE ticket_booking_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    avatar VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    type ENUM('football', 'flight', 'concert') NOT NULL,
    description TEXT,
    location VARCHAR(255),
    venue VARCHAR(255),
    event_date DATETIME NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    available_seats INT DEFAULT 100,
    total_seats INT DEFAULT 100,
    image_url VARCHAR(500) DEFAULT NULL,
    status ENUM('active', 'sold_out', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS football_matches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT,
    home_team VARCHAR(100) NOT NULL,
    away_team VARCHAR(100) NOT NULL,
    league VARCHAR(100),
    stadium VARCHAR(255),
    match_date DATETIME NOT NULL,
    home_logo VARCHAR(500),
    away_logo VARCHAR(500),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS flights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT,
    airline VARCHAR(100) NOT NULL,
    flight_number VARCHAR(20) NOT NULL,
    departure_city VARCHAR(100) NOT NULL,
    arrival_city VARCHAR(100) NOT NULL,
    departure_time DATETIME NOT NULL,
    arrival_time DATETIME NOT NULL,
    class ENUM('economy', 'business', 'first') DEFAULT 'economy',
    airline_logo VARCHAR(500),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS concerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT,
    artist VARCHAR(150) NOT NULL,
    genre VARCHAR(100),
    venue VARCHAR(255) NOT NULL,
    concert_date DATETIME NOT NULL,
    artist_image VARCHAR(500),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    event_id INT NOT NULL,
    type ENUM('football', 'flight', 'concert') NOT NULL,
    quantity INT DEFAULT 1,
    total_price DECIMAL(10, 2) NOT NULL,
    booking_status ENUM('confirmed', 'pending', 'cancelled') DEFAULT 'confirmed',
    payment_status ENUM('paid', 'unpaid', 'refunded') DEFAULT 'paid',
    booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@tickets.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
('Mohamed Alokl', 'mohamed@tickets.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user');

INSERT INTO events (title, type, description, location, venue, event_date, price, available_seats, total_seats, image_url, status) VALUES
('Real Madrid vs Barcelona', 'football', 'El Clasico - La Liga matchday 32', 'Madrid, Spain', 'Santiago Bernabéu', '2026-06-15 21:00:00', 150.00, 80000, 81044, NULL, 'active'),
('Liverpool vs Man City', 'football', 'Premier League - Title decider', 'Liverpool, England', 'Anfield', '2026-06-20 17:30:00', 120.00, 50000, 54074, NULL, 'active'),
('PSG vs Bayern Munich', 'football', 'Champions League Semi-Final', 'Paris, France', 'Parc des Princes', '2026-07-01 21:00:00', 200.00, 45000, 47929, NULL, 'active'),
('AC Milan vs Inter Milan', 'football', 'Derby della Madonnina - Serie A', 'Milan, Italy', 'San Siro', '2026-07-10 20:45:00', 130.00, 75000, 80018, NULL, 'active'),
('Juventus vs Napoli', 'football', 'Serie A - Top of the table clash', 'Turin, Italy', 'Allianz Stadium', '2026-07-15 18:00:00', 110.00, 40000, 41507, NULL, 'active'),
('Al Ahly vs Zamalek', 'football', 'Cairo Derby - Egyptian Premier League', 'Cairo, Egypt', 'Cairo International Stadium', '2026-06-25 20:00:00', 50.00, 70000, 75000, NULL, 'active');

INSERT INTO football_matches (event_id, home_team, away_team, league, stadium, match_date) VALUES
(1, 'Real Madrid', 'Barcelona', 'La Liga', 'Santiago Bernabéu', '2026-06-15 21:00:00'),
(2, 'Liverpool', 'Manchester City', 'Premier League', 'Anfield', '2026-06-20 17:30:00'),
(3, 'PSG', 'Bayern Munich', 'Champions League', 'Parc des Princes', '2026-07-01 21:00:00'),
(4, 'AC Milan', 'Inter Milan', 'Serie A', 'San Siro', '2026-07-10 20:45:00'),
(5, 'Juventus', 'Napoli', 'Serie A', 'Allianz Stadium', '2026-07-15 18:00:00'),
(6, 'Al Ahly', 'Zamalek', 'Egyptian Premier League', 'Cairo International Stadium', '2026-06-25 20:00:00');

INSERT INTO events (title, type, description, location, venue, event_date, price, available_seats, total_seats, image_url, status) VALUES
('Cairo to Dubai', 'flight', 'Direct flight - EgyptAir', 'Cairo → Dubai', 'Cairo International Airport', '2026-06-18 08:00:00', 350.00, 150, 200, NULL, 'active'),
('London to New York', 'flight', 'Transatlantic - British Airways', 'London → New York', 'Heathrow Airport', '2026-06-22 10:00:00', 850.00, 280, 350, NULL, 'active'),
('Paris to Tokyo', 'flight', 'Long haul - Air France', 'Paris → Tokyo', 'Charles de Gaulle Airport', '2026-07-05 14:00:00', 1200.00, 200, 300, NULL, 'active'),
('Dubai to Istanbul', 'flight', 'Emirates Premium', 'Dubai → Istanbul', 'Dubai International Airport', '2026-07-12 06:00:00', 450.00, 180, 250, NULL, 'active'),
('Cairo to London', 'flight', 'Direct flight - EgyptAir', 'Cairo → London', 'Cairo International Airport', '2026-07-20 11:00:00', 600.00, 160, 220, NULL, 'active');

INSERT INTO flights (event_id, airline, flight_number, departure_city, arrival_city, departure_time, arrival_time, class) VALUES
(7, 'EgyptAir', 'MS-901', 'Cairo', 'Dubai', '2026-06-18 08:00:00', '2026-06-18 12:30:00', 'economy'),
(8, 'British Airways', 'BA-178', 'London', 'New York', '2026-06-22 10:00:00', '2026-06-22 13:00:00', 'economy'),
(9, 'Air France', 'AF-276', 'Paris', 'Tokyo', '2026-07-05 14:00:00', '2026-07-06 09:00:00', 'economy'),
(10, 'Emirates', 'EK-121', 'Dubai', 'Istanbul', '2026-07-12 06:00:00', '2026-07-12 10:30:00', 'business'),
(11, 'EgyptAir', 'MS-777', 'Cairo', 'London', '2026-07-20 11:00:00', '2026-07-20 15:00:00', 'economy');

INSERT INTO events (title, type, description, location, venue, event_date, price, available_seats, total_seats, image_url, status) VALUES
('Amr Diab Live', 'concert', 'The legendary Amr Diab live in concert', 'Cairo, Egypt', 'Cairo Festival City', '2026-06-28 20:00:00', 100.00, 5000, 8000, NULL, 'active'),
('Coldplay World Tour', 'concert', 'Music of the Spheres World Tour', 'London, UK', 'Wembley Stadium', '2026-07-08 19:00:00', 250.00, 60000, 90000, NULL, 'active'),
('The Weeknd After Hours', 'concert', 'After Hours Til Dawn Tour', 'Los Angeles, USA', 'SoFi Stadium', '2026-07-18 20:00:00', 180.00, 50000, 70000, NULL, 'active'),
('Ed Sheeran Mathematics', 'concert', 'Mathematics Tour 2026', 'Paris, France', 'Stade de France', '2026-08-01 19:30:00', 200.00, 70000, 80000, NULL, 'active'),
('Travis Scott Utopia', 'concert', 'Utopia World Tour', 'Dubai, UAE', 'Coca-Cola Arena', '2026-08-10 21:00:00', 300.00, 15000, 17000, NULL, 'active');

INSERT INTO concerts (event_id, artist, genre, venue, concert_date) VALUES
(12, 'Amr Diab', 'Arabic Pop', 'Cairo Festival City', '2026-06-28 20:00:00'),
(13, 'Coldplay', 'Alternative Rock', 'Wembley Stadium', '2026-07-08 19:00:00'),
(14, 'The Weeknd', 'R&B / Pop', 'SoFi Stadium', '2026-07-18 20:00:00'),
(15, 'Ed Sheeran', 'Pop / Folk', 'Stade de France', '2026-08-01 19:30:00'),
(16, 'Travis Scott', 'Hip Hop / Rap', 'Coca-Cola Arena', '2026-08-10 21:00:00');

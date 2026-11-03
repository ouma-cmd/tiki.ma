-- ==============================================================
-- BASE DE DONNÉES MYSQL POUR TIKI.MA (LARAVEL BACKEND)
-- Version: MySQL 8.0 / MariaDB 10.4+
-- Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ==============================================================

CREATE DATABASE IF NOT EXISTS `tiki_ma` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `tiki_ma`;

-- --------------------------------------------------------
-- 1. Table `users`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'traveler',
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comptes Démo préconfigurés (Mot de passe: password123)
-- Hash bcrypt de 'password123': $2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `phone`) VALUES
(1, 'Sara Mansouri', 'user@tiki.ma', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'traveler', '+212 661 00 11 22'),
(2, 'Youssef Benkirane', 'immo@tiki.ma', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'host', '+212 662 33 44 55'),
(3, 'Prestige Auto Maroc', 'auto@tiki.ma', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'auto', '+212 522 99 88 77'),
(4, 'Super Administrateur', 'admin@tiki.ma', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '+212 522 00 00 00');

-- --------------------------------------------------------
-- 2. Table `properties`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `properties`;
CREATE TABLE `properties` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `rating` decimal(3,2) NOT NULL DEFAULT 4.90,
  `bedrooms` int(11) NOT NULL DEFAULT 1,
  `bathrooms` int(11) NOT NULL DEFAULT 1,
  `guests` int(11) NOT NULL DEFAULT 2,
  `amenities` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `tag` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reviewsCount` int(11) NOT NULL DEFAULT 0,
  `image` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `gallery` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `host_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `properties_city_index` (`city`),
  KEY `properties_type_index` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `properties` (`id`, `name`, `type`, `city`, `price`, `rating`, `bedrooms`, `bathrooms`, `guests`, `amenities`, `tag`, `reviewsCount`, `image`, `gallery`, `latitude`, `longitude`, `host_id`) VALUES
(1, 'Riad Anour — Patio et fontaine', 'Riad', 'Marrakech', 1200.00, 4.97, 4, 3, 8, '["Climatisation", "Wifi inclus", "Terrasse", "Hammam"]', 'Top Riad', 184, 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1000&q=80"]', 31.6295000, -7.9811000, 2),
(2, 'Villa Palmeraie — Vue océan', 'Villa', 'Agadir', 2800.00, 4.95, 5, 4, 12, '["Piscine privée", "Climatisation", "Wifi inclus", "Parking sécurisé", "Terrasse"]', 'Piscine', 97, 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80"]', 30.4278000, -9.5981000, 2),
(3, 'Penthouse Lusail — Terrasse 360°', 'Appartement', 'Casablanca', 950.00, 4.82, 3, 2, 6, '["Climatisation", "Wifi inclus", "Parking sécurisé", "Terrasse"]', 'Nouveau', 62, 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80"]', 33.5731000, -7.5898000, 2),
(4, 'Dar Moucha — Jardin d’orangers', 'Riad', 'Fès', 850.00, 4.91, 3, 3, 6, '["Climatisation", "Wifi inclus", "Terrasse"]', 'Top Riad', 124, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80"]', 34.0181000, -5.0078000, 2),
(5, 'Villa Mogador — Face à l’Atlantique', 'Villa', 'Essaouira', 1950.00, 4.88, 4, 3, 8, '["Piscine privée", "Wifi inclus", "Terrasse", "Parking sécurisé"]', 'Piscine', 85, 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80"]', 31.5085000, -9.7595000, 2),
(6, 'Appartement Malabata — Vue Détroit', 'Appartement', 'Tanger', 800.00, 4.79, 2, 1, 4, '["Climatisation", "Wifi inclus", "Terrasse"]', 'Nouveau', 41, 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80', '["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"]', 35.7595000, -5.8340000, 2);

-- --------------------------------------------------------
-- 3. Table `cars`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `cars`;
CREATE TABLE `cars` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `brand` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `specs` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pricePerDay` decimal(10,2) NOT NULL,
  `tag` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'car',
  `categories` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `agencies` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `transmission` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Automatique',
  `fuel` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Essence',
  `seats` int(11) DEFAULT 5,
  `doors` int(11) DEFAULT 5,
  `luggage` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `consumption` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `deposit` decimal(10,2) DEFAULT 5000.00,
  `rating` decimal(3,2) DEFAULT 4.90,
  `reviewsCount` int(11) DEFAULT 0,
  `description` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `features` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `photos` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `plate` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `driver` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Disponible',
  `tier_price_1_3` decimal(10,2) DEFAULT NULL,
  `tier_price_4_7` decimal(10,2) DEFAULT NULL,
  `tier_price_8_plus` decimal(10,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `cars` (`id`, `brand`, `model`, `specs`, `pricePerDay`, `tag`, `icon`, `categories`, `agencies`, `transmission`, `fuel`, `seats`, `doors`, `luggage`, `consumption`, `deposit`, `rating`, `reviewsCount`, `description`, `features`, `photos`, `plate`, `driver`, `status`, `tier_price_1_3`, `tier_price_4_7`, `tier_price_8_plus`) VALUES
(1, 'Dacia', 'Duster 4×4', 'Automatique · 5 places · Diesel', 350.00, 'Disponible', 'car', '["Économique", "SUV & 4x4"]', '["Aéroport Marrakech Menara (RAK)", "Aéroport Casablanca Mohammed V (CMN)", "Aéroport Tanger Ibn Battouta (TNG)", "Aéroport Agadir Al Massira (AGA)", "Centre-ville Rabat Agdal"]', 'Automatique EDC', 'Diesel', 5, 5, '3 valises', '5.2 L / 100 km', 5000.00, 4.88, 142, 'Le SUV polyvalent par excellence pour explorer le Maroc.', '["Climatisation automatique", "Écran tactile 8 pouces", "Caméra de recul"]', '[{"url": "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1200&q=80", "title": "Dacia Duster 4x4"}]', '26-A-89420', 'Hamid B. (Casablanca)', 'Disponible', 380.00, 350.00, 320.00),
(2, 'Tesla', 'Model Y Grande Autonomie', 'Électrique · 5 places · 533 km', 1500.00, '100% Électrique', 'car', '["Luxe & Premium", "Électrique", "SUV & 4x4"]', '["Aéroport Marrakech Menara (RAK)", "Aéroport Casablanca Mohammed V (CMN)", "Centre-ville Rabat Agdal"]', 'Automatique Dual Motor', '100% Électrique', 5, 5, '4 valises', '16.9 kWh / 100 km', 15000.00, 4.96, 88, 'Vivez la conduite du futur sur les routes marocaines.', '["Autopilot amélioré", "Supercharge gratuite Tiki", "Toit panoramique"]', '[{"url": "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80", "title": "Tesla Model Y"}]', '11-B-34201', 'Rachid T. (Marrakech)', 'Disponible', 1650.00, 1500.00, 1350.00),
(3, 'Mercedes-Benz', 'Classe S 500 Longue', 'Chauffeur inclus · Prestige V8', 2800.00, 'Avec chauffeur', 'car', '["Luxe & Premium", "Avec chauffeur"]', '["Aéroport Marrakech Menara (RAK)", "Aéroport Casablanca Mohammed V (CMN)", "Aéroport Tanger Ibn Battouta (TNG)"]', 'Automatique 9G-Tronic', 'Hybride Essence', 4, 4, '3 valises', '8.4 L / 100 km', 20000.00, 4.98, 76, 'Le summum du luxe automobile avec chauffeur privé en tenue d’apparat.', '["Chauffeur bilingue inclus", "Sièges massants", "Wi-Fi 5G"]', '[{"url": "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80", "title": "Mercedes Classe S"}]', '01-A-77889', 'Mehdi K. (Casablanca)', 'En mission', 3000.00, 2800.00, 2500.00);

-- --------------------------------------------------------
-- 4. Table `services`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `services`;
CREATE TABLE `services` (
  `id` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `services` (`id`, `icon`, `title`, `description`, `price`) VALUES
('airport', 'plane', 'Transfert aéroport', 'Chauffeur privé avec panneau nominatif, eau fraîche et wifi embarqué. Suivi vol en temps réel.', '400 MAD aller simple'),
('chauffeur', 'user', 'Location avec chauffeur', 'Votre chauffeur personnel pour explorer la région à votre rythme, à la demi-journée ou à la journée.', '800 MAD / demi-journée'),
('tour', 'map', 'Circuit touristique VIP', 'Guide-chauffeur bilingue. Itinéraires personnalisés sur les sites incontournables du Maroc.', '1 200 MAD / journée'),
('self-drive', 'key', 'Self-drive', 'Conduisez librement avec GPS intégré, assistance téléphonique 24h et couverture totale incluses.', 'À partir de 350 MAD / jour'),
('desert', 'sun', 'Excursion 4×4 désert', 'Traversée du Sahara avec guide local expérimenté. Bivouac sous les étoiles en option.', '2 800 MAD / personne'),
('events', 'star', 'Événements et mariages', 'Flotte premium pour vos événements. Cortège nuptial, séminaires, soirées prestige sur devis.', 'Sur devis');

-- --------------------------------------------------------
-- 5. Table `reviews`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE `reviews` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `reviewable_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `reviewable_id` bigint(20) UNSIGNED DEFAULT NULL,
  `author` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `avatar` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rating` decimal(3,2) NOT NULL DEFAULT 5.00,
  `comment` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `label` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `score` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `reviews` (`id`, `reviewable_type`, `reviewable_id`, `author`, `avatar`, `date`, `rating`, `comment`) VALUES
(1, 'user', 1, 'Sophie Martin', 'SM', 'Octobre 2026', 5.00, 'Séjour inoubliable ! Le riad est encore plus beau en vrai que sur les photos. Service aux petits soins.'),
(2, 'user', 2, 'Ahmed Berrada', 'AB', 'Septembre 2026', 5.00, 'Véhicule livré directement à la sortie de l’aéroport Menara sans aucune attente. Très propre et confortable.'),
(3, 'user', 3, 'Carlos Diaz', 'CD', 'Août 2026', 4.90, 'Excellente expérience globale. Le chauffeur était très professionnel et ponctuel. Tiki facilite vraiment les séjours au Maroc.');

-- --------------------------------------------------------
-- 6. Table `bookings`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `bookings`;
CREATE TABLE `bookings` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `property_id` bigint(20) UNSIGNED DEFAULT NULL,
  `car_id` bigint(20) UNSIGNED DEFAULT NULL,
  `property_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `car_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `arrival_date` date DEFAULT NULL,
  `departure_date` date DEFAULT NULL,
  `nights` int(11) DEFAULT 1,
  `guests_count` int(11) DEFAULT 1,
  `total_price` decimal(10,2) NOT NULL DEFAULT 0.00,
  `pricing_details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'confirmed',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `bookings_reference_unique` (`reference`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `bookings` (`id`, `reference`, `user_id`, `property_id`, `property_name`, `first_name`, `last_name`, `email`, `phone`, `arrival_date`, `departure_date`, `nights`, `guests_count`, `total_price`, `status`) VALUES
(1, 'TK-842109', 1, 1, 'Riad Anour (Marrakech)', 'Sara', 'Mansouri', 'user@tiki.ma', '+212 661 00 11 22', '2026-11-15', '2026-11-20', 5, 2, 7260.00, 'confirmed');

-- --------------------------------------------------------
-- 7. Table `transfers`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `transfers`;
CREATE TABLE `transfers` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `airport` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `flight_number` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_time` datetime NOT NULL,
  `vehicle_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Berline VIP',
  `contact_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contact_phone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'confirmed',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 8. Table personal_access_tokens (Sanctum)
-- --------------------------------------------------------
DROP TABLE IF EXISTS personal_access_tokens;
CREATE TABLE personal_access_tokens (
  id bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  	okenable_type varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  	okenable_id bigint(20) UNSIGNED NOT NULL,
  
ame varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  	oken varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  bilities text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  last_used_at timestamp NULL DEFAULT NULL,
  expires_at timestamp NULL DEFAULT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY personal_access_tokens_token_unique (	oken),
  KEY personal_access_tokens_tokenable_type_tokenable_id_index (	okenable_type,	okenable_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

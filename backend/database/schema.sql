-- ============================================
-- METEO-BURUNDI DATABASE
-- MySQL 8+
-- ============================================

CREATE DATABASE IF NOT EXISTS meteo_burundi
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE meteo_burundi;

-- ============================================
-- 1. USERS
-- Simple users and administrators
-- ============================================

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    status ENUM('active', 'inactive', 'suspended')
        NOT NULL DEFAULT 'active',
    photo VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- 2. PROVINCES
-- ============================================

CREATE TABLE provinces (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- 3. COMMUNES
-- ============================================

CREATE TABLE communes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    province_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_commune_province
        FOREIGN KEY (province_id)
        REFERENCES provinces(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    UNIQUE KEY unique_commune_province (province_id, name)
) ENGINE=InnoDB;

-- ============================================
-- 4. LOCALITIES
-- ============================================

CREATE TABLE localities (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    commune_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    latitude DECIMAL(10,7) NOT NULL,
    longitude DECIMAL(10,7) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_locality_commune
        FOREIGN KEY (commune_id)
        REFERENCES communes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_locality_name (name),
    INDEX idx_locality_coordinates (latitude, longitude)
) ENGINE=InnoDB;

-- ============================================
-- 5. WEATHER OBSERVATIONS
-- ============================================

CREATE TABLE weather_observations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    locality_id BIGINT UNSIGNED NOT NULL,

    temperature DECIMAL(5,2) NULL,
    apparent_temperature DECIMAL(5,2) NULL,
    humidity DECIMAL(5,2) NULL,
    rainfall DECIMAL(8,2) NULL,
    precipitation DECIMAL(8,2) NULL,
    precipitation_probability DECIMAL(5,2) NULL,
    wind_speed DECIMAL(6,2) NULL,
    wind_direction DECIMAL(6,2) NULL,
    atmospheric_pressure DECIMAL(7,2) NULL,
    weather_code INT NULL,

    observation_time DATETIME NOT NULL,
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data_source VARCHAR(100) DEFAULT 'Open-Meteo',

    CONSTRAINT fk_observation_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_observation_locality_time
        (locality_id, observation_time)
) ENGINE=InnoDB;

-- ============================================
-- 6. WEATHER FORECASTS
-- ============================================

CREATE TABLE weather_forecasts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    locality_id BIGINT UNSIGNED NOT NULL,

    forecast_date DATE NOT NULL,
    temperature_min DECIMAL(5,2) NULL,
    temperature_max DECIMAL(5,2) NULL,
    humidity DECIMAL(5,2) NULL,
    rain_probability DECIMAL(5,2) NULL,
    expected_rainfall DECIMAL(8,2) NULL,
    wind_speed DECIMAL(6,2) NULL,
    weather_code INT NULL,

    data_source VARCHAR(100) DEFAULT 'Open-Meteo',
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_forecast_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    UNIQUE KEY unique_locality_forecast
        (locality_id, forecast_date),

    INDEX idx_forecast_date (forecast_date)
) ENGINE=InnoDB;

-- ============================================
-- 7. AI ANALYSES
-- ============================================

CREATE TABLE ai_analyses (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    locality_id BIGINT UNSIGNED NOT NULL,

    analysis_type VARCHAR(100) NOT NULL,
    analysis_start DATE NULL,
    analysis_end DATE NULL,

    rainfall_trend TEXT NULL,
    analysis_result TEXT NOT NULL,

    model_name VARCHAR(150) NULL,
    confidence_score DECIMAL(5,2) NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ai_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_ai_locality_date
        (locality_id, created_at)
) ENGINE=InnoDB;

-- ============================================
-- 8. FAVORITE LOCATIONS
-- ============================================

CREATE TABLE favorite_locations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    locality_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_favorite_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_favorite_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    UNIQUE KEY unique_user_locality
        (user_id, locality_id)
) ENGINE=InnoDB;

-- ============================================
-- 9. NOTIFICATION SUBSCRIPTIONS
-- Abonnements aux alertes meteo d'une localite
-- ============================================

CREATE TABLE notification_subscriptions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    locality_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_subscription_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_subscription_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    UNIQUE KEY unique_subscription (user_id, locality_id)
) ENGINE=InnoDB;

-- ============================================
-- 10. NOTIFICATIONS (alertes meteo generees)
-- ============================================

CREATE TABLE notifications (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    locality_id BIGINT UNSIGNED NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    severity ENUM('info', 'warning', 'danger') NOT NULL DEFAULT 'warning',
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    alert_date DATE NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_notification_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_notification_locality
        FOREIGN KEY (locality_id)
        REFERENCES localities(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    UNIQUE KEY unique_notification
        (user_id, locality_id, alert_type, alert_date),

    INDEX idx_notification_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- ============================================
-- 11. SETTINGS (parametres de l'application)
-- Stockage cle/valeur pour les reglages administrateur
-- ============================================

CREATE TABLE settings (
    setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
    setting_value TEXT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- END OF DATABASE
-- ============================================

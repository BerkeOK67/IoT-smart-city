-- Akıllı Şehir IoT Veritabanı Şeması

-- Cihaz tipleri enum
CREATE TYPE device_type AS ENUM (
    'temperature_humidity',
    'air_quality',
    'traffic',
    'lighting',
    'energy'
);

-- Cihaz durumları enum
CREATE TYPE device_status AS ENUM (
    'active',
    'inactive',
    'maintenance',
    'error'
);

-- Alarm tipleri enum
CREATE TYPE alert_type AS ENUM (
    'high_temperature',
    'low_humidity',
    'poor_air_quality',
    'high_traffic',
    'device_offline',
    'high_energy',
    'sensor_error'
);

-- Alarm seviyeleri enum
CREATE TYPE alert_severity AS ENUM (
    'low',
    'medium',
    'high',
    'critical'
);

-- Kullanıcı rolleri enum
CREATE TYPE user_role AS ENUM (
    'admin',
    'operator',
    'viewer'
);

-- Cihazlar tablosu
CREATE TABLE devices (
    id SERIAL PRIMARY KEY,
    device_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    device_type device_type NOT NULL,
    status device_status DEFAULT 'active',
    location_name VARCHAR(200),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    description VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP
);

CREATE INDEX idx_devices_device_id ON devices(device_id);
CREATE INDEX idx_devices_status ON devices(status);
CREATE INDEX idx_devices_type ON devices(device_type);

-- Sensör verileri tablosu
CREATE TABLE sensor_data (
    id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    temperature DECIMAL(5, 2),
    humidity DECIMAL(5, 2),
    air_quality DECIMAL(6, 2),
    traffic_count INTEGER,
    light_level DECIMAL(8, 2),
    energy_consumption DECIMAL(10, 2),
    raw_data JSONB,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sensor_data_device_id ON sensor_data(device_id);
CREATE INDEX idx_sensor_data_timestamp ON sensor_data(timestamp);

-- Alarmlar tablosu
CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    alert_type alert_type NOT NULL,
    severity alert_severity DEFAULT 'medium',
    message VARCHAR(500) NOT NULL,
    threshold_value DECIMAL(10, 2),
    actual_value DECIMAL(10, 2),
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alerts_device_id ON alerts(device_id);
CREATE INDEX idx_alerts_created_at ON alerts(created_at);
CREATE INDEX idx_alerts_is_resolved ON alerts(is_resolved);

-- Kullanıcılar tablosu
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role user_role DEFAULT 'viewer',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);

-- Örnek veri ekleme
INSERT INTO devices (device_id, name, device_type, location_name, latitude, longitude) VALUES
('sensor001', 'Kadıköy Merkez Hava Kalitesi', 'air_quality', 'Kadıköy, İstanbul', 40.9910, 29.0230),
('sensor002', 'Beşiktaş Sıcaklık-Nem Sensörü', 'temperature_humidity', 'Beşiktaş, İstanbul', 41.0420, 29.0047),
('sensor003', 'Şişli Trafik Sensörü', 'traffic', 'Şişli, İstanbul', 41.0602, 28.9877),
('sensor004', 'Bakırköy Akıllı Aydınlatma', 'lighting', 'Bakırköy, İstanbul', 40.9803, 28.8718),
('sensor005', 'Üsküdar Enerji Tüketim', 'energy', 'Üsküdar, İstanbul', 41.0234, 29.0153);

-- Varsayılan admin kullanıcı (şifre: admin123)
INSERT INTO users (username, email, hashed_password, full_name, role) VALUES
('admin', 'admin@smartcity.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.bL.dMkG5lA5lXy', 'Sistem Yöneticisi', 'admin');

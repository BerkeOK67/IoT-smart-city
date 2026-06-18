# Akıllı Şehir IoT Projesi

IoT cihazlarından gerçek zamanlı veri toplayarak bulut platformuna aktaran, verileri analiz eden ve akıllı şehir yönetim paneli sunan kapsamlı bir IoT çözümü.

## Özellikler

- **Gerçek Zamanlı Veri Toplama**: MQTT protokolü ile sensör verilerini anlık toplama
- **Çoklu Sensör Desteği**: Sıcaklık, nem, hava kalitesi, trafik, aydınlatma ve enerji sensörleri
- **Akıllı Alarm Sistemi**: Eşik değer aşımlarında otomatik alarm üretimi
- **Modern Dashboard**: React tabanlı gerçek zamanlı izleme paneli
- **Veri Analizi**: Günlük, haftalık ve aylık trend analizleri
- **Raporlama**: PDF ve Excel formatında rapor oluşturma
- **Harita Görünümü**: Cihazların coğrafi konumlarını görüntüleme
- **RESTful API**: Tüm işlevler için kapsamlı API

## Teknoloji Stack

### Backend
- Python 3.12
- FastAPI
- SQLAlchemy
- PostgreSQL
- Paho MQTT

### Frontend
- Next.js 14
- React 18
- Tailwind CSS
- Recharts
- Leaflet (Harita)

### IoT
- ESP32/ESP8266 desteği
- MQTT protokolü
- Sensör simülatörü

### DevOps
- Docker & Docker Compose
- Eclipse Mosquitto (MQTT Broker)

## Kurulum

### Gereksinimler
- Docker ve Docker Compose
- Node.js 18+ (geliştirme için)
- Python 3.12+ (geliştirme için)
- PostgreSQL (Docker dışı kullanım için)

### Docker ile Hızlı Başlangıç

```bash
# Projeyi klonlayın
cd smart-city-iot/docker

# Servisleri başlatın
docker-compose up -d

# Simülatörü de başlatmak için
docker-compose --profile simulator up -d
```

Servisler:
- **Dashboard**: http://localhost:3000
- **API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **MQTT Broker**: localhost:1883

### Manuel Kurulum

#### Backend

```bash
cd backend

# Virtual environment oluşturun
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Bağımlılıkları yükleyin
pip install -r requirements.txt

# Environment dosyasını oluşturun
cp .env.example .env

# Veritabanını oluşturun (PostgreSQL gerekli)
# DATABASE_URL'i .env dosyasında ayarlayın

# Sunucuyu başlatın
uvicorn main:app --reload
```

#### Frontend

```bash
cd frontend

# Bağımlılıkları yükleyin
npm install

# Geliştirme sunucusunu başlatın
npm run dev
```

#### IoT Simülatörü

```bash
cd iot-devices/simulator

# Bağımlılıkları yükleyin
pip install -r requirements.txt

# Cihazları kaydedin ve simülasyonu başlatın
python sensor_simulator.py --register --simulate --interval 5
```

## API Kullanımı

### Cihaz İşlemleri

```bash
# Tüm cihazları listele
GET /api/devices/

# Cihaz ekle
POST /api/devices/
{
  "device_id": "sensor001",
  "name": "Sıcaklık Sensörü",
  "device_type": "temperature_humidity",
  "location_name": "İstanbul"
}

# Cihaz detayı
GET /api/devices/{id}
```

### Sensör Verileri

```bash
# Son veriler
GET /api/sensors/latest

# Cihaza ait veriler
GET /api/sensors/device/{device_id}?hours=24

# Veri ekle
POST /api/sensors/
{
  "device_id": "sensor001",
  "temperature": 25.5,
  "humidity": 60
}
```

### Alarmlar

```bash
# Açık alarmlar
GET /api/alerts/unresolved

# Alarm çöz
PATCH /api/alerts/{id}/resolve
```

### Analitik

```bash
# Dashboard özeti
GET /api/analytics/dashboard

# Günlük analiz
GET /api/analytics/daily?days=7

# Enerji tüketimi
GET /api/analytics/energy-consumption?days=30
```

## Proje Yapısı

```
smart-city-iot/
├── backend/
│   ├── api/
│   │   ├── routes/
│   │   │   ├── devices.py
│   │   │   ├── sensors.py
│   │   │   ├── alerts.py
│   │   │   ├── analytics.py
│   │   │   ├── reports.py
│   │   │   └── auth.py
│   │   └── schemas.py
│   ├── models/
│   │   ├── device.py
│   │   ├── sensor_data.py
│   │   ├── alert.py
│   │   └── user.py
│   ├── services/
│   │   ├── mqtt_service.py
│   │   └── alert_service.py
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx (Dashboard)
│   │   │   ├── devices/
│   │   │   ├── sensors/
│   │   │   ├── alerts/
│   │   │   ├── analytics/
│   │   │   ├── reports/
│   │   │   ├── map/
│   │   │   └── settings/
│   │   ├── components/
│   │   └── lib/
│   └── package.json
├── iot-devices/
│   ├── simulator/
│   │   └── sensor_simulator.py
│   └── esp32/
│       └── sensor_node.ino
├── docker/
│   ├── docker-compose.yml
│   └── Dockerfile.*
└── docs/
```

## Alarm Eşik Değerleri

| Metrik | Eşik | Alarm Tipi |
|--------|------|------------|
| Sıcaklık | > 40°C | high_temperature |
| Nem | < 20% | low_humidity |
| Hava Kalitesi | > 300 AQI | poor_air_quality |
| Trafik | > 1000 araç | high_traffic |
| Enerji | > 500 kWh | high_energy |

## ESP32 Kurulumu

1. Arduino IDE'de ESP32 board'unu ekleyin
2. Gerekli kütüphaneleri yükleyin:
   - PubSubClient
   - ArduinoJson
   - DHT sensor library
3. `iot-devices/esp32/sensor_node.ino` dosyasını açın
4. WiFi ve MQTT ayarlarını güncelleyin
5. Kodu ESP32'ye yükleyin

## Katkıda Bulunma

1. Projeyi fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişikliklerinizi commit edin (`git commit -m 'Add amazing feature'`)
4. Branch'inizi push edin (`git push origin feature/amazing-feature`)
5. Pull Request açın

## Lisans

Bu proje MIT lisansı altında lisanslanmıştır.

## İletişim

Proje hakkında sorularınız için issue açabilirsiniz.

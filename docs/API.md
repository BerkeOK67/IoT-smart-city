# Akıllı Şehir IoT API Dokümantasyonu

## Genel Bilgi

- **Base URL**: `http://localhost:8000/api`
- **Format**: JSON
- **Authentication**: Bearer Token (JWT)

## Endpoints

### Kimlik Doğrulama

#### Kayıt
```http
POST /auth/register
Content-Type: application/json

{
  "username": "operator1",
  "email": "operator@example.com",
  "password": "securepassword123",
  "full_name": "Operatör Adı"
}
```

#### Giriş
```http
POST /auth/login
Content-Type: application/x-www-form-urlencoded

username=admin&password=admin123
```

**Yanıt:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

---

### Cihazlar

#### Tüm Cihazları Listele
```http
GET /devices/?status=active&device_type=temperature_humidity
```

**Query Parameters:**
- `skip`: Başlangıç offset (default: 0)
- `limit`: Maksimum kayıt sayısı (default: 100)
- `status`: Durum filtresi (active, inactive, maintenance, error)
- `device_type`: Tip filtresi

#### Cihaz Detayı
```http
GET /devices/{id}
```

#### Yeni Cihaz Ekle
```http
POST /devices/
Content-Type: application/json

{
  "device_id": "sensor010",
  "name": "Yeni Sensör",
  "device_type": "temperature_humidity",
  "location_name": "Ankara",
  "latitude": 39.9334,
  "longitude": 32.8597,
  "description": "Merkez istasyonu sensörü"
}
```

#### Cihaz Güncelle
```http
PUT /devices/{id}
Content-Type: application/json

{
  "name": "Güncellenmiş İsim",
  "status": "maintenance"
}
```

#### Cihaz Sil
```http
DELETE /devices/{id}
```

#### Cihaz İstatistikleri
```http
GET /devices/stats/summary
```

**Yanıt:**
```json
{
  "total_devices": 8,
  "active": 6,
  "inactive": 1,
  "maintenance": 1,
  "error": 0
}
```

---

### Sensör Verileri

#### Son Veriler
```http
GET /sensors/latest?limit=50&device_id=1
```

#### Cihaza Ait Veriler
```http
GET /sensors/device/{device_id}?hours=24
```

#### Veri Ekle
```http
POST /sensors/
Content-Type: application/json

{
  "device_id": "sensor001",
  "temperature": 25.5,
  "humidity": 65.0,
  "air_quality": 120,
  "timestamp": "2026-06-18T10:30:00"
}
```

#### Toplu Veri Ekle
```http
POST /sensors/batch
Content-Type: application/json

[
  {
    "device_id": "sensor001",
    "temperature": 25.5,
    "humidity": 65.0
  },
  {
    "device_id": "sensor002",
    "temperature": 26.0,
    "humidity": 62.0
  }
]
```

#### Ortalamalar
```http
GET /sensors/averages?hours=24&device_id=1
```

**Yanıt:**
```json
{
  "period_hours": 24,
  "avg_temperature": 25.5,
  "avg_humidity": 62.3,
  "avg_air_quality": 135.5,
  "avg_energy_consumption": 250.0,
  "total_traffic_count": 15000,
  "data_points": 288
}
```

#### Geçmiş Veriler
```http
GET /sensors/history?device_id=1&metric=temperature&days=7
```

---

### Alarmlar

#### Tüm Alarmlar
```http
GET /alerts/?severity=critical&is_resolved=false
```

#### Çözülmemiş Alarmlar
```http
GET /alerts/unresolved
```

#### Cihaza Ait Alarmlar
```http
GET /alerts/device/{device_id}
```

#### Alarm Çöz
```http
PATCH /alerts/{id}/resolve
```

#### Alarm İstatistikleri
```http
GET /alerts/stats/summary
```

**Yanıt:**
```json
{
  "total_alerts": 45,
  "unresolved": 5,
  "critical": 1,
  "high": 2,
  "resolved": 40
}
```

---

### Analitik

#### Dashboard Özeti
```http
GET /analytics/dashboard
```

**Yanıt:**
```json
{
  "total_devices": 8,
  "active_devices": 6,
  "total_alerts": 45,
  "unresolved_alerts": 5,
  "avg_temperature": 26.5,
  "avg_humidity": 58.0,
  "avg_air_quality": 145.0
}
```

#### Saatlik Analiz
```http
GET /analytics/hourly/{device_id}?hours=24
```

#### Günlük Analiz
```http
GET /analytics/daily?days=7&device_id=1
```

#### Cihaz Karşılaştırması
```http
GET /analytics/device-comparison
```

#### Alarm Trendi
```http
GET /analytics/alerts-trend?days=7
```

#### Enerji Tüketimi
```http
GET /analytics/energy-consumption?days=30
```

---

### Raporlar

#### Günlük Özet
```http
GET /reports/daily-summary?date=2026-06-18
```

#### Haftalık Özet
```http
GET /reports/weekly-summary
```

#### Cihaz Raporu
```http
GET /reports/device/{device_id}?days=30
```

---

## Hata Kodları

| Kod | Açıklama |
|-----|----------|
| 200 | Başarılı |
| 201 | Oluşturuldu |
| 204 | İçerik Yok (Silme işlemi) |
| 400 | Geçersiz İstek |
| 401 | Yetkisiz |
| 403 | Erişim Reddedildi |
| 404 | Bulunamadı |
| 500 | Sunucu Hatası |

## Örnek Hata Yanıtı

```json
{
  "detail": "Cihaz bulunamadı"
}
```

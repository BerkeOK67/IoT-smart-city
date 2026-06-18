# Render'da Deploy Rehberi

## Ön Gereksinimler

1. [Render](https://render.com) hesabı oluşturun (GitHub ile giriş yapabilirsiniz)
2. Bu projeyi GitHub'a pushlayın

## Adım 1: GitHub'a Push

```bash
cd smart-city-iot
git init
git add .
git commit -m "Initial commit - Smart City IoT System"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADINIZ/smart-city-iot.git
git push -u origin main
```

## Adım 2: Render'da Blueprint ile Deploy

1. [Render Dashboard](https://dashboard.render.com) açın
2. **New** → **Blueprint** tıklayın
3. GitHub reponuzu seçin
4. `render.yaml` dosyası otomatik algılanacak
5. **Apply** tıklayın

## Adım 3: Environment Variables Ayarlama

Deploy tamamlandıktan sonra:

### Backend API:
- `DATABASE_URL` → Otomatik (Render PostgreSQL)
- `SECRET_KEY` → Otomatik oluşturulur

### Frontend Dashboard:
- `NEXT_PUBLIC_API_URL` → Backend URL'nizi girin
  - Örnek: `https://smart-city-api.onrender.com/api`

### Simulator:
- `API_URL` → Backend URL'nizi girin
  - Örnek: `https://smart-city-api.onrender.com/api`

## Adım 4: Servisleri Kontrol Et

Tüm servisler "Live" olduktan sonra:

- **Backend API**: `https://smart-city-api.onrender.com`
- **Frontend**: `https://smart-city-dashboard.onrender.com`
- **PostgreSQL**: Otomatik bağlı

## Notlar

### Ücretsiz Plan Limitleri:
- Web servisleri 15 dakika inaktivite sonrası uyku moduna geçer
- İlk istekte ~30 saniye bekleyebilir (cold start)
- PostgreSQL 90 gün sonra silinir (yenilenebilir)
- Worker (simulator) sürekli çalışır

### Uyku Modunu Engellemek:
Ücretsiz planda uyku modunu engellemek için [UptimeRobot](https://uptimerobot.com) kullanabilirsiniz:
1. UptimeRobot hesabı açın
2. HTTP monitor ekleyin
3. URL: `https://smart-city-api.onrender.com/health`
4. Interval: 5 dakika

## Manuel Deploy (Blueprint Olmadan)

### 1. PostgreSQL Oluştur
- Render Dashboard → **New** → **PostgreSQL**
- Name: `smart-city-db`
- Plan: Free
- **Create Database**

### 2. Backend API Oluştur
- **New** → **Web Service**
- GitHub reposunu bağla
- Root Directory: `backend`
- Environment: Docker
- Plan: Free
- Environment Variables:
  ```
  DATABASE_URL=<PostgreSQL Internal URL>
  SECRET_KEY=<rastgele-guclu-anahtar>
  MQTT_ENABLED=false
  ```

### 3. Frontend Oluştur
- **New** → **Web Service**
- Root Directory: `frontend`
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Environment Variables:
  ```
  NEXT_PUBLIC_API_URL=https://smart-city-api.onrender.com/api
  ```

### 4. Simulator Oluştur
- **New** → **Background Worker**
- Root Directory: `iot-devices/simulator`
- Environment: Docker
- Environment Variables:
  ```
  API_URL=https://smart-city-api.onrender.com/api
  ```

## Sorun Giderme

### "Build failed" hatası:
- Logs sekmesini kontrol edin
- Dockerfile path'lerinin doğru olduğundan emin olun

### Database bağlantı hatası:
- DATABASE_URL'nin doğru olduğunu kontrol edin
- Internal URL kullanın (External değil)

### Frontend API'ye bağlanamıyor:
- CORS ayarlarını kontrol edin (backend'de * ayarlı)
- NEXT_PUBLIC_API_URL'nin doğru olduğunu kontrol edin

"""
IoT Sensör Simülatörü - Gelişmiş Versiyon
Hızlandırılmış simülasyon ve gerçek hava durumu API entegrasyonu

Özellikler:
- Zaman hızlandırma (örn: 15 gerçek saniye = 30 simülasyon dakikası)
- OpenWeatherMap API ile gerçek hava durumu verisi
- Saat başlarında API'den veri çekme
- Aradaki sürelerde interpolasyon
"""

import json
import random
import time
import math
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple
import paho.mqtt.client as mqtt
import requests
import os
from dotenv import load_dotenv

load_dotenv()


class WeatherAPIClient:
    """OpenWeatherMap API istemcisi"""
    
    def __init__(self, api_key: str = None, city: str = "Istanbul,TR"):
        self.api_key = api_key or os.getenv("OPENWEATHER_API_KEY", "")
        self.city = city
        self.base_url = "https://api.openweathermap.org/data/2.5/weather"
        self.last_fetch: Optional[datetime] = None
        self.cached_data: Optional[Dict] = None
        self.cache_duration = 300  # 5 dakika cache
        
    def fetch_weather(self) -> Optional[Dict]:
        """Hava durumu verisini çeker"""
        if not self.api_key:
            return None
            
        # Cache kontrolü
        if self.cached_data and self.last_fetch:
            if (datetime.now() - self.last_fetch).seconds < self.cache_duration:
                return self.cached_data
        
        try:
            response = requests.get(
                self.base_url,
                params={
                    "q": self.city,
                    "appid": self.api_key,
                    "units": "metric"  # Celsius
                },
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.cached_data = {
                    "temperature": data["main"]["temp"],
                    "humidity": data["main"]["humidity"],
                    "feels_like": data["main"]["feels_like"],
                    "pressure": data["main"]["pressure"],
                    "description": data["weather"][0]["description"],
                    "wind_speed": data["wind"]["speed"],
                    "clouds": data["clouds"]["all"],
                    "fetched_at": datetime.now().isoformat()
                }
                self.last_fetch = datetime.now()
                print(f"☁️ Hava durumu güncellendi: {self.cached_data['temperature']}°C, %{self.cached_data['humidity']} nem")
                return self.cached_data
            else:
                print(f"⚠️ Hava API hatası: {response.status_code}")
                return None
                
        except Exception as e:
            print(f"⚠️ Hava API bağlantı hatası: {e}")
            return None


class TimeSimulator:
    """Hızlandırılmış zaman simülatörü"""
    
    def __init__(self, time_multiplier: float = 120, start_hour: int = None):
        """
        Args:
            time_multiplier: Zaman çarpanı (120 = 15 saniyede 30 dakika)
            start_hour: Başlangıç saati (None ise şu anki saat)
        """
        self.time_multiplier = time_multiplier
        self.real_start_time = datetime.now()
        
        if start_hour is not None:
            # Belirtilen saatten başla
            self.sim_start_time = datetime.now().replace(
                hour=start_hour, minute=0, second=0, microsecond=0
            )
        else:
            self.sim_start_time = datetime.now()
        
        self.last_hour_checked = -1
        
    def get_simulation_time(self) -> datetime:
        """Simülasyon zamanını döndürür"""
        real_elapsed = (datetime.now() - self.real_start_time).total_seconds()
        sim_elapsed_seconds = real_elapsed * self.time_multiplier
        sim_time = self.sim_start_time + timedelta(seconds=sim_elapsed_seconds)
        return sim_time
    
    def get_simulation_hour(self) -> int:
        """Simülasyon saatini döndürür"""
        return self.get_simulation_time().hour
    
    def is_new_hour(self) -> bool:
        """Yeni bir saate geçildi mi kontrol eder"""
        current_hour = self.get_simulation_hour()
        if current_hour != self.last_hour_checked:
            self.last_hour_checked = current_hour
            return True
        return False
    
    def get_time_info(self) -> Dict:
        """Zaman bilgilerini döndürür"""
        sim_time = self.get_simulation_time()
        return {
            "real_time": datetime.now().strftime("%H:%M:%S"),
            "sim_time": sim_time.strftime("%H:%M:%S"),
            "sim_hour": sim_time.hour,
            "sim_minute": sim_time.minute,
            "multiplier": self.time_multiplier
        }


class RealisticSensorSimulator:
    """Gerçekçi sensör değerleri üreten simülatör"""
    
    def __init__(self, weather_client: WeatherAPIClient = None):
        self.previous_values: Dict[str, Dict[str, float]] = {}
        self.base_temperatures: Dict[str, float] = {}
        self.weather_client = weather_client
        self.hourly_targets: Dict[int, Dict[str, float]] = {}
        self.last_weather_data: Optional[Dict] = None
        
    def update_weather_targets(self, hour: int) -> Dict[str, float]:
        """Saat başında hava durumu hedeflerini günceller"""
        targets = {
            "temperature": self.get_default_temperature(hour),
            "humidity": self.get_default_humidity(hour)
        }
        
        # API'den gerçek veri çekmeyi dene
        if self.weather_client:
            weather_data = self.weather_client.fetch_weather()
            if weather_data:
                self.last_weather_data = weather_data
                # Gerçek veriyi baz al, ama saat etkisini de ekle
                base_temp = weather_data["temperature"]
                base_humidity = weather_data["humidity"]
                
                # Günün saatine göre ayarla (API mevcut saati verir, simülasyon farklı saatte olabilir)
                hour_diff = hour - datetime.now().hour
                temp_adjustment = self._get_hour_temp_adjustment(hour)
                
                targets["temperature"] = base_temp + temp_adjustment
                targets["humidity"] = base_humidity + self._get_hour_humidity_adjustment(hour)
                
                print(f"   🎯 Saat {hour:02d}:00 hedefleri: {targets['temperature']:.1f}°C, %{targets['humidity']:.1f}")
        
        self.hourly_targets[hour] = targets
        return targets
    
    def _get_hour_temp_adjustment(self, hour: int) -> float:
        """Saate göre sıcaklık ayarı"""
        # Öğlen 14:00'te max (+3), gece 05:00'te min (-5)
        adjustments = {
            0: -3, 1: -4, 2: -4.5, 3: -5, 4: -5, 5: -4.5,
            6: -3, 7: -1, 8: 0, 9: 1, 10: 2, 11: 2.5,
            12: 3, 13: 3, 14: 3, 15: 2.5, 16: 2, 17: 1,
            18: 0, 19: -1, 20: -1.5, 21: -2, 22: -2.5, 23: -3
        }
        return adjustments.get(hour, 0)
    
    def _get_hour_humidity_adjustment(self, hour: int) -> float:
        """Saate göre nem ayarı"""
        # Gece yüksek nem, gündüz düşük
        adjustments = {
            0: 8, 1: 10, 2: 12, 3: 13, 4: 13, 5: 12,
            6: 8, 7: 3, 8: -2, 9: -7, 10: -12, 11: -15,
            12: -18, 13: -18, 14: -18, 15: -15, 16: -12, 17: -8,
            18: -3, 19: 0, 20: 3, 21: 5, 22: 6, 23: 7
        }
        return adjustments.get(hour, 0)
    
    def get_default_temperature(self, hour: int) -> float:
        """Varsayılan sıcaklık (API yoksa)"""
        temp_curve = {
            0: 16, 1: 15, 2: 14, 3: 14, 4: 14, 5: 15,
            6: 16, 7: 18, 8: 20, 9: 22, 10: 24, 11: 26,
            12: 27, 13: 28, 14: 28, 15: 28, 16: 27, 17: 26,
            18: 24, 19: 22, 20: 20, 21: 19, 22: 18, 23: 17
        }
        return temp_curve.get(hour, 20)
    
    def get_default_humidity(self, hour: int) -> float:
        """Varsayılan nem (API yoksa)"""
        humidity_curve = {
            0: 75, 1: 78, 2: 80, 3: 82, 4: 83, 5: 82,
            6: 78, 7: 72, 8: 65, 9: 58, 10: 52, 11: 48,
            12: 45, 13: 42, 14: 40, 15: 42, 16: 45, 17: 50,
            18: 55, 19: 60, 20: 65, 21: 68, 22: 70, 23: 73
        }
        return humidity_curve.get(hour, 60)
    
    def get_target_value(self, hour: int, minute: int, metric: str) -> float:
        """Mevcut saat ve dakikaya göre hedef değeri interpolasyon ile hesaplar"""
        current_hour_target = self.hourly_targets.get(hour, {}).get(metric)
        next_hour = (hour + 1) % 24
        next_hour_target = self.hourly_targets.get(next_hour, {}).get(metric)
        
        # Hedefler yoksa varsayılanları kullan
        if current_hour_target is None:
            if metric == "temperature":
                current_hour_target = self.get_default_temperature(hour)
            else:
                current_hour_target = self.get_default_humidity(hour)
                
        if next_hour_target is None:
            if metric == "temperature":
                next_hour_target = self.get_default_temperature(next_hour)
            else:
                next_hour_target = self.get_default_humidity(next_hour)
        
        # Lineer interpolasyon
        progress = minute / 60.0
        target = current_hour_target + (next_hour_target - current_hour_target) * progress
        return target
    
    def get_hour_based_air_quality(self, hour: int) -> float:
        """Saate göre hava kalitesi (AQI)"""
        aqi_curve = {
            0: 40, 1: 35, 2: 30, 3: 28, 4: 30, 5: 35,
            6: 50, 7: 80, 8: 120, 9: 100, 10: 85, 11: 75,
            12: 70, 13: 65, 14: 60, 15: 65, 16: 75, 17: 110,
            18: 130, 19: 100, 20: 80, 21: 65, 22: 55, 23: 45
        }
        return aqi_curve.get(hour, 70)
    
    def smooth_transition(
        self, 
        current: float, 
        target: float, 
        max_change: float,
        noise_factor: float = 0.3
    ) -> float:
        """Mevcut değerden hedef değere yumuşak geçiş"""
        diff = target - current
        change = max(min(diff * 0.15, max_change), -max_change)
        noise = random.uniform(-noise_factor, noise_factor)
        return current + change + noise
    
    def generate_temperature(self, device_id: str, hour: int, minute: int) -> float:
        """Gerçekçi sıcaklık değeri"""
        target_temp = self.get_target_value(hour, minute, "temperature")
        
        # Cihaza özel offset
        if device_id not in self.base_temperatures:
            self.base_temperatures[device_id] = random.uniform(-1.5, 1.5)
        target_temp += self.base_temperatures[device_id]
        
        prev = self.previous_values.get(device_id, {}).get("temperature")
        if prev is not None:
            new_temp = self.smooth_transition(prev, target_temp, max_change=0.3, noise_factor=0.1)
        else:
            new_temp = target_temp + random.uniform(-0.5, 0.5)
        
        new_temp = max(5, min(45, new_temp))
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["temperature"] = new_temp
        
        return round(new_temp, 2)
    
    def generate_humidity(self, device_id: str, hour: int, minute: int, temperature: float) -> float:
        """Gerçekçi nem değeri"""
        target_humidity = self.get_target_value(hour, minute, "humidity")
        
        # Sıcaklık etkisi
        temp_effect = (temperature - 22) * -0.3
        target_humidity += temp_effect
        
        prev = self.previous_values.get(device_id, {}).get("humidity")
        if prev is not None:
            new_humidity = self.smooth_transition(prev, target_humidity, max_change=1.0, noise_factor=0.3)
        else:
            new_humidity = target_humidity + random.uniform(-2, 2)
        
        new_humidity = max(15, min(98, new_humidity))
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["humidity"] = new_humidity
        
        return round(new_humidity, 2)
    
    def generate_air_quality(self, device_id: str, hour: int) -> float:
        """Gerçekçi AQI değeri"""
        target_aqi = self.get_hour_based_air_quality(hour)
        
        prev = self.previous_values.get(device_id, {}).get("air_quality")
        if prev is not None:
            new_aqi = self.smooth_transition(prev, target_aqi, max_change=4, noise_factor=1.5)
        else:
            new_aqi = target_aqi + random.uniform(-8, 8)
        
        new_aqi = max(15, min(400, new_aqi))
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["air_quality"] = new_aqi
        
        return round(new_aqi, 2)
    
    def generate_traffic_count(self, device_id: str, hour: int, minute: int) -> int:
        """Gerçekçi trafik sayısı"""
        traffic_curve = {
            0: 20, 1: 15, 2: 10, 3: 8, 4: 10, 5: 30,
            6: 150, 7: 450, 8: 800, 9: 600, 10: 350, 11: 300,
            12: 400, 13: 450, 14: 350, 15: 300, 16: 400, 17: 700,
            18: 850, 19: 550, 20: 300, 21: 180, 22: 100, 23: 50
        }
        current = traffic_curve.get(hour, 200)
        next_hour = (hour + 1) % 24
        next_val = traffic_curve.get(next_hour, 200)
        target = current + (next_val - current) * (minute / 60.0)
        
        prev = self.previous_values.get(device_id, {}).get("traffic_count")
        if prev is not None:
            new_count = self.smooth_transition(prev, target, max_change=30, noise_factor=15)
        else:
            new_count = target + random.randint(-20, 20)
        
        new_count = max(3, min(1500, int(new_count)))
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["traffic_count"] = new_count
        
        return new_count
    
    def generate_light_level(self, device_id: str, hour: int, minute: int) -> float:
        """Gerçekçi ışık seviyesi"""
        # Güneş pozisyonuna göre
        time_decimal = hour + minute / 60.0
        
        if 6 <= time_decimal <= 19:
            # Gündüz
            sun_progress = (time_decimal - 6) / 13  # 0-1 arası
            sun_height = math.sin(sun_progress * math.pi)  # 0-1-0 eğrisi
            target = 100 + (900 * sun_height)
        else:
            # Gece
            target = random.uniform(40, 120)
        
        prev = self.previous_values.get(device_id, {}).get("light_level")
        if prev is not None:
            new_light = self.smooth_transition(prev, target, max_change=25, noise_factor=8)
        else:
            new_light = target + random.uniform(-15, 15)
        
        new_light = max(0, min(1200, new_light))
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["light_level"] = new_light
        
        return round(new_light, 2)
    
    def generate_energy_consumption(self, device_id: str, hour: int, minute: int, device_type: str) -> float:
        """Gerçekçi enerji tüketimi"""
        time_decimal = hour + minute / 60.0
        
        if device_type == "lighting":
            # Aydınlatma - gece daha fazla
            if 6 <= time_decimal <= 19:
                target = random.uniform(0.3, 1.2)
            else:
                target = random.uniform(2.0, 4.0)
        else:
            # Genel enerji
            energy_curve = {
                0: 55, 1: 50, 2: 45, 3: 42, 4: 45, 5: 55,
                6: 80, 7: 130, 8: 220, 9: 300, 10: 340, 11: 360,
                12: 320, 13: 350, 14: 370, 15: 360, 16: 340, 17: 300,
                18: 240, 19: 190, 20: 150, 21: 120, 22: 95, 23: 70
            }
            current = energy_curve.get(hour, 150)
            next_hour = (hour + 1) % 24
            next_val = energy_curve.get(next_hour, 150)
            target = current + (next_val - current) * (minute / 60.0)
        
        prev = self.previous_values.get(device_id, {}).get("energy_consumption")
        if prev is not None:
            if device_type == "lighting":
                new_energy = self.smooth_transition(prev, target, max_change=0.2, noise_factor=0.08)
            else:
                new_energy = self.smooth_transition(prev, target, max_change=12, noise_factor=4)
        else:
            new_energy = target + random.uniform(-3, 3)
        
        new_energy = max(0.1, new_energy)
        
        if device_id not in self.previous_values:
            self.previous_values[device_id] = {}
        self.previous_values[device_id]["energy_consumption"] = new_energy
        
        return round(new_energy, 2)


class SensorSimulator:
    def __init__(
        self,
        api_url: str = None,
        mqtt_broker: str = None,
        mqtt_port: int = 1883,
        use_mqtt: bool = False,
        time_multiplier: float = 1.0,
        start_hour: int = None,
        weather_api_key: str = None
    ):
        self.api_url = api_url or os.getenv("API_URL", "http://localhost:8000/api")
        self.mqtt_broker = mqtt_broker or os.getenv("MQTT_BROKER", "localhost")
        self.mqtt_port = mqtt_port
        self.use_mqtt = use_mqtt
        
        # Zaman simülasyonu
        self.time_sim = TimeSimulator(time_multiplier, start_hour) if time_multiplier > 1 else None
        self.time_multiplier = time_multiplier
        
        # Hava durumu API
        self.weather_client = WeatherAPIClient(weather_api_key) if weather_api_key else None
        
        self.devices = self._create_devices()
        self.realistic_sim = RealisticSensorSimulator(self.weather_client)
        
        if use_mqtt:
            self.mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
            self.mqtt_client.on_connect = self._on_connect
            self.mqtt_client.connect(self.mqtt_broker, self.mqtt_port, 60)
            self.mqtt_client.loop_start()

    def _on_connect(self, client, userdata, flags, rc, properties=None):
        print(f"MQTT Broker'a bağlandı: {self.mqtt_broker}:{self.mqtt_port}")

    def _create_devices(self) -> List[Dict]:
        return [
            {
                "device_id": "sensor001",
                "name": "Kadıköy Merkez Hava Kalitesi",
                "device_type": "air_quality",
                "location_name": "Kadıköy, İstanbul",
                "latitude": 40.9910,
                "longitude": 29.0230
            },
            {
                "device_id": "sensor002",
                "name": "Beşiktaş Sıcaklık-Nem Sensörü",
                "device_type": "temperature_humidity",
                "location_name": "Beşiktaş, İstanbul",
                "latitude": 41.0420,
                "longitude": 29.0047
            },
            {
                "device_id": "sensor003",
                "name": "Şişli Trafik Sensörü",
                "device_type": "traffic",
                "location_name": "Şişli, İstanbul",
                "latitude": 41.0602,
                "longitude": 28.9877
            },
            {
                "device_id": "sensor004",
                "name": "Bakırköy Akıllı Aydınlatma",
                "device_type": "lighting",
                "location_name": "Bakırköy, İstanbul",
                "latitude": 40.9803,
                "longitude": 28.8718
            },
            {
                "device_id": "sensor005",
                "name": "Üsküdar Enerji Tüketim",
                "device_type": "energy",
                "location_name": "Üsküdar, İstanbul",
                "latitude": 41.0234,
                "longitude": 29.0153
            },
            {
                "device_id": "sensor006",
                "name": "Ataşehir Hava Kalitesi",
                "device_type": "air_quality",
                "location_name": "Ataşehir, İstanbul",
                "latitude": 40.9923,
                "longitude": 29.1244
            },
            {
                "device_id": "sensor007",
                "name": "Maltepe Sıcaklık Sensörü",
                "device_type": "temperature_humidity",
                "location_name": "Maltepe, İstanbul",
                "latitude": 40.9320,
                "longitude": 29.1305
            },
            {
                "device_id": "sensor008",
                "name": "Fatih Trafik Sensörü",
                "device_type": "traffic",
                "location_name": "Fatih, İstanbul",
                "latitude": 41.0186,
                "longitude": 28.9497
            }
        ]

    def register_devices(self):
        print("Cihazlar API'ye kaydediliyor...")
        for device in self.devices:
            try:
                response = requests.post(
                    f"{self.api_url}/devices/",
                    json=device,
                    timeout=10
                )
                if response.status_code == 201:
                    print(f"✓ Kayıt başarılı: {device['name']}")
                elif response.status_code == 400:
                    print(f"○ Zaten kayıtlı: {device['name']}")
                else:
                    print(f"✗ Kayıt hatası: {device['name']} - {response.status_code}")
            except requests.exceptions.RequestException as e:
                print(f"✗ Bağlantı hatası: {device['name']} - {e}")

    def get_current_time(self) -> Tuple[int, int]:
        """Mevcut saat ve dakikayı döndürür (simülasyon veya gerçek)"""
        if self.time_sim:
            sim_time = self.time_sim.get_simulation_time()
            return sim_time.hour, sim_time.minute
        else:
            now = datetime.now()
            return now.hour, now.minute

    def generate_sensor_data(self, device: Dict) -> Dict:
        device_id = device["device_id"]
        device_type = device["device_type"]
        hour, minute = self.get_current_time()
        
        base_data = {
            "device_id": device_id,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
        if device_type == "temperature_humidity":
            temp = self.realistic_sim.generate_temperature(device_id, hour, minute)
            humidity = self.realistic_sim.generate_humidity(device_id, hour, minute, temp)
            base_data["temperature"] = temp
            base_data["humidity"] = humidity
        
        elif device_type == "air_quality":
            base_data["air_quality"] = self.realistic_sim.generate_air_quality(device_id, hour)
            base_data["temperature"] = self.realistic_sim.generate_temperature(device_id, hour, minute)
        
        elif device_type == "traffic":
            base_data["traffic_count"] = self.realistic_sim.generate_traffic_count(device_id, hour, minute)
        
        elif device_type == "lighting":
            base_data["light_level"] = self.realistic_sim.generate_light_level(device_id, hour, minute)
            base_data["energy_consumption"] = self.realistic_sim.generate_energy_consumption(
                device_id, hour, minute, device_type
            )
        
        elif device_type == "energy":
            base_data["energy_consumption"] = self.realistic_sim.generate_energy_consumption(
                device_id, hour, minute, device_type
            )
        
        return base_data

    def send_data_via_api(self, data: Dict):
        try:
            response = requests.post(
                f"{self.api_url}/sensors/",
                json=data,
                timeout=10
            )
            if response.status_code == 201:
                details = []
                if "temperature" in data:
                    details.append(f"T:{data['temperature']}°C")
                if "humidity" in data:
                    details.append(f"H:%{data['humidity']}")
                if "air_quality" in data:
                    details.append(f"AQI:{data['air_quality']}")
                if "traffic_count" in data:
                    details.append(f"Trafik:{data['traffic_count']}")
                if "light_level" in data:
                    details.append(f"Işık:{int(data['light_level'])}lux")
                if "energy_consumption" in data:
                    details.append(f"E:{data['energy_consumption']}kWh")
                
                print(f"  → {data['device_id']}: {', '.join(details)}")
            else:
                print(f"  ✗ API hatası: {response.status_code}")
        except requests.exceptions.RequestException as e:
            print(f"  ✗ API bağlantı hatası: {e}")

    def send_data_via_mqtt(self, data: Dict):
        topic = f"smart-city/sensors/{data['device_id']}"
        self.mqtt_client.publish(topic, json.dumps(data))
        print(f"  → MQTT: {topic}")

    def simulate(self, interval: int = 5, duration: int = None):
        mode_str = "Hızlandırılmış" if self.time_multiplier > 1 else "Gerçek Zamanlı"
        weather_str = "API Aktif" if self.weather_client and self.weather_client.api_key else "Varsayılan"
        
        print(f"\n{'='*70}")
        print(f"IoT Sensör Simülasyonu - {mode_str} Mod")
        print(f"{'='*70}")
        print(f"  Veri aralığı    : {interval} saniye")
        print(f"  Cihaz sayısı    : {len(self.devices)}")
        print(f"  Zaman çarpanı   : {self.time_multiplier}x")
        print(f"  Hava durumu     : {weather_str}")
        if self.time_sim:
            info = self.time_sim.get_time_info()
            print(f"  Başlangıç saati : {info['sim_time']}")
        print(f"{'='*70}\n")
        
        start_time = time.time()
        iteration = 0
        
        try:
            while True:
                iteration += 1
                hour, minute = self.get_current_time()
                
                # Saat başında hava durumu güncelle
                if self.time_sim and self.time_sim.is_new_hour():
                    print(f"\n🕐 Yeni saat: {hour:02d}:00 - Hava durumu hedefleri güncelleniyor...")
                    self.realistic_sim.update_weather_targets(hour)
                
                # Zaman bilgisi
                if self.time_sim:
                    info = self.time_sim.get_time_info()
                    print(f"\n[{info['real_time']}] Simülasyon: {info['sim_time']} (İterasyon {iteration})")
                else:
                    print(f"\n[{datetime.now().strftime('%H:%M:%S')}] İterasyon {iteration}")
                
                # Veri gönder
                for device in self.devices:
                    data = self.generate_sensor_data(device)
                    
                    if self.use_mqtt:
                        self.send_data_via_mqtt(data)
                    else:
                        self.send_data_via_api(data)
                
                if duration and (time.time() - start_time) >= duration:
                    print(f"\n{duration} saniye doldu, simülasyon durduruluyor...")
                    break
                
                time.sleep(interval)
                
        except KeyboardInterrupt:
            print("\n\nSimülasyon durduruldu.")
        finally:
            if self.use_mqtt:
                self.mqtt_client.loop_stop()
                self.mqtt_client.disconnect()

    def send_single_batch(self):
        print("Tek seferlik veri gönderiliyor...")
        for device in self.devices:
            data = self.generate_sensor_data(device)
            if self.use_mqtt:
                self.send_data_via_mqtt(data)
            else:
                self.send_data_via_api(data)
        print("Tüm cihazlar için veri gönderildi.")


def main():
    import argparse
    
    parser = argparse.ArgumentParser(description="IoT Sensör Simülatörü")
    parser.add_argument("--register", action="store_true", help="Cihazları API'ye kaydet")
    parser.add_argument("--simulate", action="store_true", help="Simülasyonu başlat")
    parser.add_argument("--single", action="store_true", help="Tek seferlik veri gönder")
    parser.add_argument("--interval", type=int, default=5, help="Veri gönderme aralığı (saniye)")
    parser.add_argument("--duration", type=int, default=None, help="Simülasyon süresi (saniye)")
    parser.add_argument("--mqtt", action="store_true", help="MQTT kullan")
    parser.add_argument("--api-url", type=str, default="http://localhost:8000/api", help="API URL")
    
    # Yeni parametreler
    parser.add_argument("--time-multiplier", type=float, default=1.0, 
                        help="Zaman çarpanı (örn: 120 = 15 saniyede 30 dakika)")
    parser.add_argument("--start-hour", type=int, default=None, 
                        help="Simülasyon başlangıç saati (0-23)")
    parser.add_argument("--weather-api-key", type=str, default=None,
                        help="OpenWeatherMap API anahtarı")
    
    args = parser.parse_args()
    
    simulator = SensorSimulator(
        api_url=args.api_url,
        use_mqtt=args.mqtt,
        time_multiplier=args.time_multiplier,
        start_hour=args.start_hour,
        weather_api_key=args.weather_api_key
    )
    
    if args.register:
        simulator.register_devices()
    
    if args.simulate:
        simulator.simulate(interval=args.interval, duration=args.duration)
    elif args.single:
        simulator.send_single_batch()
    elif not args.register:
        print("IoT Sensör Simülatörü - Gelişmiş Versiyon")
        print("\nKullanım örnekleri:")
        print("  Normal mod:")
        print("    python sensor_simulator.py --register --simulate")
        print("\n  Hızlandırılmış mod (15 saniyede 30 dakika):")
        print("    python sensor_simulator.py --simulate --time-multiplier 120 --start-hour 6")
        print("\n  Hava durumu API ile:")
        print("    python sensor_simulator.py --simulate --weather-api-key YOUR_API_KEY")
        print("\n  Tüm özellikler:")
        print("    python sensor_simulator.py --simulate --time-multiplier 120 --start-hour 6 --weather-api-key KEY")


if __name__ == "__main__":
    main()

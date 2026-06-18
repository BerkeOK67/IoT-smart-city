import json
import os
from datetime import datetime
from typing import Callable, Optional
import paho.mqtt.client as mqtt
from sqlalchemy.orm import Session

from models import Device, SensorData
from models.database import SessionLocal
from services.alert_service import AlertService


class MQTTService:
    def __init__(
        self,
        broker_host: str = None,
        broker_port: int = 1883,
        username: str = None,
        password: str = None
    ):
        self.broker_host = broker_host or os.getenv("MQTT_BROKER_HOST", "localhost")
        self.broker_port = broker_port
        self.username = username or os.getenv("MQTT_USERNAME")
        self.password = password or os.getenv("MQTT_PASSWORD")
        
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        self.client.on_connect = self._on_connect
        self.client.on_message = self._on_message
        self.client.on_disconnect = self._on_disconnect
        
        if self.username and self.password:
            self.client.username_pw_set(self.username, self.password)
        
        self.topics = [
            "smart-city/sensors/#",
            "smart-city/devices/#",
            "smart-city/alerts/#"
        ]
        
        self.message_callback: Optional[Callable] = None
        self.alert_service = AlertService()

    def _on_connect(self, client, userdata, flags, rc, properties=None):
        print(f"MQTT Broker'a bağlandı: {self.broker_host}:{self.broker_port}")
        for topic in self.topics:
            client.subscribe(topic)
            print(f"Abone olundu: {topic}")

    def _on_disconnect(self, client, userdata, rc, properties=None):
        print(f"MQTT Broker bağlantısı kesildi. Kod: {rc}")

    def _on_message(self, client, userdata, msg):
        try:
            topic = msg.topic
            payload = json.loads(msg.payload.decode())
            
            print(f"Mesaj alındı - Topic: {topic}")
            
            if "sensors" in topic:
                self._process_sensor_data(payload)
            elif "devices" in topic:
                self._process_device_status(payload)
            
            if self.message_callback:
                self.message_callback(topic, payload)
                
        except json.JSONDecodeError as e:
            print(f"JSON parse hatası: {e}")
        except Exception as e:
            print(f"Mesaj işleme hatası: {e}")

    def _process_sensor_data(self, payload: dict):
        db = SessionLocal()
        try:
            device_id = payload.get("device_id")
            device = db.query(Device).filter(Device.device_id == device_id).first()
            
            if not device:
                print(f"Cihaz bulunamadı: {device_id}")
                return
            
            sensor_data = SensorData(
                device_id=device.id,
                temperature=payload.get("temperature"),
                humidity=payload.get("humidity"),
                air_quality=payload.get("air_quality"),
                traffic_count=payload.get("traffic_count"),
                light_level=payload.get("light_level"),
                energy_consumption=payload.get("energy_consumption"),
                raw_data=payload,
                timestamp=datetime.fromisoformat(payload.get("timestamp", datetime.utcnow().isoformat()))
            )
            
            device.last_seen = datetime.utcnow()
            
            db.add(sensor_data)
            db.commit()
            
            self.alert_service.check_thresholds(db, device, sensor_data)
            
            print(f"Sensör verisi kaydedildi: {device_id}")
            
        except Exception as e:
            print(f"Sensör verisi kaydetme hatası: {e}")
            db.rollback()
        finally:
            db.close()

    def _process_device_status(self, payload: dict):
        db = SessionLocal()
        try:
            device_id = payload.get("device_id")
            status = payload.get("status")
            
            device = db.query(Device).filter(Device.device_id == device_id).first()
            if device:
                device.status = status
                device.last_seen = datetime.utcnow()
                db.commit()
                print(f"Cihaz durumu güncellendi: {device_id} -> {status}")
                
        except Exception as e:
            print(f"Cihaz durumu güncelleme hatası: {e}")
            db.rollback()
        finally:
            db.close()

    def connect(self):
        try:
            self.client.connect(self.broker_host, self.broker_port, 60)
            return True
        except Exception as e:
            print(f"MQTT bağlantı hatası: {e}")
            return False

    def start(self):
        if self.connect():
            self.client.loop_start()
            print("MQTT servisi başlatıldı")

    def stop(self):
        self.client.loop_stop()
        self.client.disconnect()
        print("MQTT servisi durduruldu")

    def publish(self, topic: str, payload: dict):
        try:
            self.client.publish(topic, json.dumps(payload))
            return True
        except Exception as e:
            print(f"MQTT publish hatası: {e}")
            return False

    def set_message_callback(self, callback: Callable):
        self.message_callback = callback

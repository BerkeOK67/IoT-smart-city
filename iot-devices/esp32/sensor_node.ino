/*
 * ESP32 Akıllı Şehir Sensör Düğümü
 * DHT22 (Sıcaklık-Nem) ve MQ135 (Hava Kalitesi) sensörleri
 * MQTT üzerinden veri gönderimi
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <ArduinoJson.h>

// WiFi Ayarları
const char* ssid = "WIFI_SSID";
const char* password = "WIFI_PASSWORD";

// MQTT Broker Ayarları
const char* mqtt_server = "MQTT_BROKER_IP";
const int mqtt_port = 1883;
const char* mqtt_user = "";
const char* mqtt_password = "";

// Cihaz Kimliği
const char* device_id = "sensor001";
const char* mqtt_topic = "smart-city/sensors/sensor001";

// Sensör Pin Tanımlamaları
#define DHT_PIN 4
#define DHT_TYPE DHT22
#define MQ135_PIN 34

// Veri Gönderme Aralığı (milisaniye)
const long interval = 30000; // 30 saniye

DHT dht(DHT_PIN, DHT_TYPE);
WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0;

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Bağlanılıyor: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi bağlantısı kuruldu");
  Serial.print("IP adresi: ");
  Serial.println(WiFi.localIP());
}

void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("Mesaj alındı [");
  Serial.print(topic);
  Serial.print("] ");
  
  for (int i = 0; i < length; i++) {
    Serial.print((char)payload[i]);
  }
  Serial.println();
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("MQTT bağlantısı deneniyor...");
    
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);
    
    if (client.connect(clientId.c_str(), mqtt_user, mqtt_password)) {
      Serial.println("bağlandı");
      client.subscribe("smart-city/commands/#");
    } else {
      Serial.print("başarısız, rc=");
      Serial.print(client.state());
      Serial.println(" 5 saniye içinde tekrar denenecek");
      delay(5000);
    }
  }
}

float readAirQuality() {
  int rawValue = analogRead(MQ135_PIN);
  float voltage = rawValue * (3.3 / 4095.0);
  float airQuality = map(rawValue, 0, 4095, 0, 500);
  return airQuality;
}

void sendSensorData() {
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();
  float airQuality = readAirQuality();
  
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("DHT sensöründen okuma başarısız!");
    return;
  }
  
  StaticJsonDocument<256> doc;
  doc["device_id"] = device_id;
  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["air_quality"] = airQuality;
  
  char timestamp[30];
  sprintf(timestamp, "2026-06-18T%02d:%02d:%02d", 
          (millis() / 3600000) % 24,
          (millis() / 60000) % 60,
          (millis() / 1000) % 60);
  doc["timestamp"] = timestamp;
  
  char jsonBuffer[256];
  serializeJson(doc, jsonBuffer);
  
  Serial.print("Gönderiliyor: ");
  Serial.println(jsonBuffer);
  
  client.publish(mqtt_topic, jsonBuffer);
}

void setup() {
  Serial.begin(115200);
  
  dht.begin();
  
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
  
  Serial.println("ESP32 Sensör Düğümü Başlatıldı");
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long now = millis();
  if (now - lastMsg > interval) {
    lastMsg = now;
    sendSensorData();
  }
}

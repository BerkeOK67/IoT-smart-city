"use client";

import { useState } from "react";
import { Settings, Bell, Shield, Database, Wifi, Save } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    notifications: true,
    emailAlerts: true,
    criticalOnly: false,
    dataRetention: 30,
    refreshInterval: 5,
    mqttEnabled: false,
  });

  const handleChange = (key: string, value: boolean | number) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    alert("Ayarlar kaydedildi!");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Ayarlar</h1>
        <p className="text-gray-500">Sistem yapılandırması ve tercihler</p>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Bildirimler</h2>
            <p className="text-sm text-gray-500">Alarm ve bildirim ayarları</p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">Bildirimleri etkinleştir</span>
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={(e) => handleChange("notifications", e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-gray-700">E-posta bildirimleri</span>
            <input
              type="checkbox"
              checked={settings.emailAlerts}
              onChange={(e) => handleChange("emailAlerts", e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>

          <label className="flex items-center justify-between">
            <span className="text-gray-700">Sadece kritik alarmlar</span>
            <input
              type="checkbox"
              checked={settings.criticalOnly}
              onChange={(e) => handleChange("criticalOnly", e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <Database className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Veri Yönetimi</h2>
            <p className="text-sm text-gray-500">Veri saklama ve yenileme ayarları</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-gray-700 mb-2">
              Veri saklama süresi (gün)
            </label>
            <select
              value={settings.dataRetention}
              onChange={(e) => handleChange("dataRetention", parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value={7}>7 gün</option>
              <option value={30}>30 gün</option>
              <option value={90}>90 gün</option>
              <option value={365}>1 yıl</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-700 mb-2">
              Veri yenileme aralığı (saniye)
            </label>
            <select
              value={settings.refreshInterval}
              onChange={(e) => handleChange("refreshInterval", parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value={5}>5 saniye</option>
              <option value={10}>10 saniye</option>
              <option value={30}>30 saniye</option>
              <option value={60}>1 dakika</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <Wifi className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">MQTT Ayarları</h2>
            <p className="text-sm text-gray-500">IoT protokol yapılandırması</p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <span className="text-gray-700">MQTT bağlantısı etkin</span>
            <input
              type="checkbox"
              checked={settings.mqttEnabled}
              onChange={(e) => handleChange("mqttEnabled", e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
          </label>

          <div>
            <label className="block text-gray-700 mb-2">Broker Adresi</label>
            <input
              type="text"
              placeholder="localhost:1883"
              disabled={!settings.mqttEnabled}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Güvenlik</h2>
            <p className="text-sm text-gray-500">Güvenlik ve erişim ayarları</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-gray-700 mb-2">API Anahtarı</label>
            <div className="flex gap-2">
              <input
                type="password"
                value="••••••••••••••••"
                readOnly
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg bg-gray-50"
              />
              <button className="btn-secondary">Yenile</button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary flex items-center gap-2">
          <Save className="w-5 h-5" />
          Ayarları Kaydet
        </button>
      </div>
    </div>
  );
}

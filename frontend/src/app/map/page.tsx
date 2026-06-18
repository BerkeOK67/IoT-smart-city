"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { MapPin, Layers, RefreshCw, ExternalLink } from "lucide-react";
import { deviceApi } from "@/lib/api";
import type { Device } from "@/types";

const MapComponent = dynamic(() => import("@/components/MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-100 rounded-xl flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-3"></div>
        <p className="text-gray-500">Harita yükleniyor...</p>
      </div>
    </div>
  ),
});

export default function MapPage() {
  const router = useRouter();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);

  const fetchDevices = async () => {
    setLoading(true);
    try {
      const data = await deviceApi.getAll();
      setDevices(data);
    } catch (error) {
      console.error("Cihaz listesi yükleme hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const devicesWithLocation = devices.filter((d) => d.latitude && d.longitude);

  const deviceTypeLabels: Record<string, string> = {
    temperature_humidity: "Sıcaklık/Nem",
    air_quality: "Hava Kalitesi",
    traffic: "Trafik",
    lighting: "Aydınlatma",
    energy: "Enerji",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Harita</h1>
          <p className="text-gray-500">Cihaz konumları ve dağılımı</p>
        </div>
        <button 
          onClick={fetchDevices}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw className="w-5 h-5" />
          Yenile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" style={{ height: "calc(100vh - 220px)" }}>
        <div className="lg:col-span-3">
          <div className="card p-0 overflow-hidden h-full" style={{ minHeight: "500px" }}>
            <MapComponent
              devices={devices}
              selectedDevice={selectedDevice}
              onDeviceSelect={setSelectedDevice}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-5 h-5 text-primary-600" />
              <h3 className="font-semibold text-gray-900">İstatistikler</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Toplam Cihaz</span>
                <span className="font-semibold text-gray-900">{devices.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Haritada Görünen</span>
                <span className="font-semibold text-gray-900">{devicesWithLocation.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Aktif</span>
                <span className="font-semibold text-green-600">
                  {devices.filter((d) => d.status === "active").length}
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Cihaz Konumları</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {devicesWithLocation.length > 0 ? (
                devicesWithLocation.map((device) => (
                  <button
                    key={device.id}
                    onClick={() => setSelectedDevice(device)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedDevice?.id === device.id
                        ? "bg-primary-50 border border-primary-200"
                        : "bg-gray-50 hover:bg-gray-100"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <MapPin
                        className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                          selectedDevice?.id === device.id
                            ? "text-primary-600"
                            : "text-gray-400"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">
                          {device.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {device.location_name || "Konum adı yok"}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-2 h-2 rounded-full ${
                            device.status === "active" ? "bg-green-500" : "bg-gray-400"
                          }`}></span>
                          <span className="text-xs text-gray-400">
                            {deviceTypeLabels[device.device_type] || device.device_type}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  Konum bilgisi olan cihaz bulunamadı
                </p>
              )}
            </div>
          </div>

          {selectedDevice && (
            <div className="card bg-primary-50 border-primary-200">
              <h3 className="font-semibold text-primary-900 mb-3">
                Seçili Cihaz
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-primary-600">Ad:</span>
                  <span className="text-primary-900 font-medium">{selectedDevice.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-primary-600">ID:</span>
                  <span className="text-primary-900">{selectedDevice.device_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-primary-600">Tip:</span>
                  <span className="text-primary-900">
                    {deviceTypeLabels[selectedDevice.device_type] || selectedDevice.device_type}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-primary-600">Konum:</span>
                  <span className="text-primary-900">{selectedDevice.location_name || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-primary-600">Koordinat:</span>
                  <span className="text-primary-900 text-xs">
                    {selectedDevice.latitude?.toFixed(4)}, {selectedDevice.longitude?.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-primary-600">Durum:</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      selectedDevice.status === "active"
                        ? "bg-green-100 text-green-700"
                        : selectedDevice.status === "error"
                        ? "bg-red-100 text-red-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {selectedDevice.status === "active" ? "Aktif" : 
                     selectedDevice.status === "error" ? "Hata" : "Pasif"}
                  </span>
                </div>
              </div>
              <button
                onClick={() => router.push(`/devices/${selectedDevice.id}`)}
                className="mt-4 w-full btn-primary flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Cihaz Detayları
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

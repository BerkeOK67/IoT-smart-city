"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Filter } from "lucide-react";
import DeviceCard from "@/components/DeviceCard";
import AddDeviceModal from "@/components/AddDeviceModal";
import { deviceApi } from "@/lib/api";
import type { Device, DeviceType, DeviceStatus } from "@/types";

const deviceTypes: { value: DeviceType | ""; label: string }[] = [
  { value: "", label: "Tüm Tipler" },
  { value: "temperature_humidity", label: "Sıcaklık/Nem" },
  { value: "air_quality", label: "Hava Kalitesi" },
  { value: "traffic", label: "Trafik" },
  { value: "lighting", label: "Aydınlatma" },
  { value: "energy", label: "Enerji" },
];

const deviceStatuses: { value: DeviceStatus | ""; label: string }[] = [
  { value: "", label: "Tüm Durumlar" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Pasif" },
  { value: "maintenance", label: "Bakımda" },
  { value: "error", label: "Hata" },
];

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<DeviceType | "">("");
  const [statusFilter, setStatusFilter] = useState<DeviceStatus | "">("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDevices = async () => {
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.device_type = typeFilter;

      const data = await deviceApi.getAll(params);
      setDevices(data);
    } catch (error) {
      console.error("Cihaz listesi yükleme hatası:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, [typeFilter, statusFilter]);

  const handleDeviceAdded = () => {
    fetchDevices();
  };

  const filteredDevices = devices.filter(
    (device) =>
      device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.device_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.location_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cihazlar</h1>
          <p className="text-gray-500">
            Toplam {devices.length} cihaz kayıtlı
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Yeni Cihaz Ekle
        </button>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Cihaz adı, ID veya konum ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as DeviceType | "")}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {deviceTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DeviceStatus | "")}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {deviceStatuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredDevices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDevices.map((device) => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Filter className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">
            {searchTerm || typeFilter || statusFilter
              ? "Arama kriterlerine uygun cihaz bulunamadı"
              : "Henüz cihaz kaydedilmemiş"}
          </p>
        </div>
      )}

      <AddDeviceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleDeviceAdded}
      />
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import {
  Thermometer,
  Wind,
  Car,
  Lightbulb,
  Zap,
  MapPin,
  Clock,
} from "lucide-react";
import type { Device, DeviceType, DeviceStatus } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";

interface DeviceCardProps {
  device: Device;
}

const deviceTypeConfig: Record<
  DeviceType,
  { icon: typeof Thermometer; color: string; label: string }
> = {
  temperature_humidity: {
    icon: Thermometer,
    color: "text-orange-500",
    label: "Sıcaklık/Nem",
  },
  air_quality: { icon: Wind, color: "text-blue-500", label: "Hava Kalitesi" },
  traffic: { icon: Car, color: "text-purple-500", label: "Trafik" },
  lighting: { icon: Lightbulb, color: "text-yellow-500", label: "Aydınlatma" },
  energy: { icon: Zap, color: "text-green-500", label: "Enerji" },
};

const statusConfig: Record<DeviceStatus, { color: string; label: string }> = {
  active: { color: "status-active", label: "Aktif" },
  inactive: { color: "status-inactive", label: "Pasif" },
  maintenance: { color: "status-maintenance", label: "Bakımda" },
  error: { color: "status-error", label: "Hata" },
};

export default function DeviceCard({ device }: DeviceCardProps) {
  const router = useRouter();
  const typeConfig = deviceTypeConfig[device.device_type];
  const statusConf = statusConfig[device.status];
  const Icon = typeConfig.icon;

  const handleClick = () => {
    router.push(`/devices/${device.id}`);
  };

  return (
    <div
      className="card hover:shadow-md transition-shadow cursor-pointer"
      onClick={handleClick}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center`}
          >
            <Icon className={`w-6 h-6 ${typeConfig.color}`} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{device.name}</h3>
            <p className="text-sm text-gray-500">{device.device_id}</p>
          </div>
        </div>
        <span className={`status-badge ${statusConf.color}`}>
          {statusConf.label}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="px-2 py-1 bg-gray-100 rounded text-xs">
            {typeConfig.label}
          </span>
        </div>

        {device.location_name && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <MapPin className="w-4 h-4" />
            <span>{device.location_name}</span>
          </div>
        )}

        {device.last_seen && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            <span>
              Son görülme:{" "}
              {formatDistanceToNow(new Date(device.last_seen), {
                addSuffix: true,
                locale: tr,
              })}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <span className="text-sm text-primary-600 font-medium">
          Detayları Görüntüle →
        </span>
      </div>
    </div>
  );
}

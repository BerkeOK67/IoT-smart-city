"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Thermometer,
  Droplets,
  Wind,
  Car,
  Lightbulb,
  Zap,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { SensorLineChart } from "@/components/Charts";
import { deviceApi, sensorApi, alertApi } from "@/lib/api";
import type { Device, SensorData, Alert } from "@/types";
import { format, formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";

const deviceTypeConfig: Record<string, { icon: any; label: string; color: string }> = {
  temperature_humidity: { icon: Thermometer, label: "Sıcaklık/Nem Sensörü", color: "text-orange-500" },
  air_quality: { icon: Wind, label: "Hava Kalitesi Sensörü", color: "text-blue-500" },
  traffic: { icon: Car, label: "Trafik Sensörü", color: "text-purple-500" },
  lighting: { icon: Lightbulb, label: "Akıllı Aydınlatma", color: "text-yellow-500" },
  energy: { icon: Zap, label: "Enerji Tüketim Sensörü", color: "text-green-500" },
};

export default function DeviceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const deviceId = params.id as string;

  const [device, setDevice] = useState<Device | null>(null);
  const [sensorData, setSensorData] = useState<SensorData[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState(2);

  const fetchData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [deviceData, sensorDataList, alertList] = await Promise.all([
        deviceApi.getById(parseInt(deviceId)),
        sensorApi.getDeviceData(parseInt(deviceId), timeRange),
        alertApi.getAll({ device_id: parseInt(deviceId) } as any).catch(() => []),
      ]);

      setDevice(deviceData);
      setSensorData(sensorDataList);
      setAlerts(alertList.filter((a: Alert) => a.device_id === parseInt(deviceId)));
    } catch (error) {
      console.error("Veri yükleme hatası:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (deviceId) {
      fetchData();
    }
  }, [deviceId, timeRange]);

  useEffect(() => {
    const interval = setInterval(() => fetchData(), 30000);
    return () => clearInterval(interval);
  }, [deviceId, timeRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-gray-500 mb-4">Cihaz bulunamadı</p>
        <button onClick={() => router.back()} className="btn-primary">
          Geri Dön
        </button>
      </div>
    );
  }

  const typeConfig = deviceTypeConfig[device.device_type] || {
    icon: Thermometer,
    label: device.device_type,
    color: "text-gray-500",
  };
  const TypeIcon = typeConfig.icon;

  const latestData = sensorData[0];
  
  const chartData = [...sensorData].reverse().map((d) => ({
    time: format(new Date(d.timestamp), "HH:mm"),
    temperature: d.temperature || 0,
    humidity: d.humidity || 0,
    air_quality: d.air_quality || 0,
    traffic_count: d.traffic_count || 0,
    light_level: d.light_level || 0,
    energy: d.energy_consumption || 0,
  }));

  const getChartConfig = () => {
    switch (device.device_type) {
      case "temperature_humidity":
        return [
          { dataKey: "temperature", color: "#f97316", name: "Sıcaklık (°C)" },
          { dataKey: "humidity", color: "#3b82f6", name: "Nem (%)" },
        ];
      case "air_quality":
        return [
          { dataKey: "air_quality", color: "#10b981", name: "Hava Kalitesi (AQI)" },
          { dataKey: "temperature", color: "#f97316", name: "Sıcaklık (°C)" },
        ];
      case "traffic":
        return [{ dataKey: "traffic_count", color: "#8b5cf6", name: "Araç Sayısı" }];
      case "lighting":
        return [
          { dataKey: "light_level", color: "#eab308", name: "Işık Seviyesi (lux)" },
          { dataKey: "energy", color: "#10b981", name: "Enerji (kWh)" },
        ];
      case "energy":
        return [{ dataKey: "energy", color: "#10b981", name: "Enerji Tüketimi (kWh)" }];
      default:
        return [{ dataKey: "temperature", color: "#f97316", name: "Değer" }];
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{device.name}</h1>
            <p className="text-gray-500">{device.device_id}</p>
          </div>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
          Yenile
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Cihaz Bilgileri</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center`}>
                <TypeIcon className={`w-6 h-6 ${typeConfig.color}`} />
              </div>
              <div>
                <p className="font-medium text-gray-900">{typeConfig.label}</p>
                <span
                  className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                    device.status === "active"
                      ? "bg-green-100 text-green-700"
                      : device.status === "error"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {device.status === "active" ? "Aktif" : device.status === "error" ? "Hata" : "Pasif"}
                </span>
              </div>
            </div>

            {device.location_name && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span>{device.location_name}</span>
              </div>
            )}

            {device.latitude && device.longitude && (
              <div className="text-sm text-gray-500">
                Koordinat: {device.latitude.toFixed(4)}, {device.longitude.toFixed(4)}
              </div>
            )}

            {device.last_seen && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>
                  Son görülme:{" "}
                  {formatDistanceToNow(new Date(device.last_seen), {
                    addSuffix: true,
                    locale: tr,
                  })}
                </span>
              </div>
            )}

            <div className="pt-4 border-t text-sm text-gray-500">
              <p>Oluşturulma: {format(new Date(device.created_at), "d MMM yyyy HH:mm", { locale: tr })}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Son Ölçümler</h3>
          {latestData ? (
            <div className="space-y-4">
              {latestData.temperature !== null && latestData.temperature !== undefined && (
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-5 h-5 text-orange-500" />
                    <span className="text-gray-700">Sıcaklık</span>
                  </div>
                  <span className="text-xl font-bold text-orange-600">{latestData.temperature}°C</span>
                </div>
              )}

              {latestData.humidity !== null && latestData.humidity !== undefined && (
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-blue-500" />
                    <span className="text-gray-700">Nem</span>
                  </div>
                  <span className="text-xl font-bold text-blue-600">%{latestData.humidity}</span>
                </div>
              )}

              {latestData.air_quality !== null && latestData.air_quality !== undefined && (
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Wind className="w-5 h-5 text-green-500" />
                    <span className="text-gray-700">Hava Kalitesi</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">{Math.round(latestData.air_quality)} AQI</span>
                </div>
              )}

              {latestData.traffic_count !== null && latestData.traffic_count !== undefined && (
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Car className="w-5 h-5 text-purple-500" />
                    <span className="text-gray-700">Trafik</span>
                  </div>
                  <span className="text-xl font-bold text-purple-600">{latestData.traffic_count} araç</span>
                </div>
              )}

              {latestData.light_level !== null && latestData.light_level !== undefined && (
                <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-yellow-500" />
                    <span className="text-gray-700">Işık Seviyesi</span>
                  </div>
                  <span className="text-xl font-bold text-yellow-600">{Math.round(latestData.light_level)} lux</span>
                </div>
              )}

              {latestData.energy_consumption !== null && latestData.energy_consumption !== undefined && (
                <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-emerald-500" />
                    <span className="text-gray-700">Enerji</span>
                  </div>
                  <span className="text-xl font-bold text-emerald-600">{latestData.energy_consumption} kWh</span>
                </div>
              )}

              <p className="text-xs text-gray-400 text-right">
                {format(new Date(latestData.timestamp), "d MMM yyyy HH:mm:ss", { locale: tr })}
              </p>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">Henüz veri yok</p>
          )}
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            Son Alarmlar
          </h3>
          {alerts.length > 0 ? (
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border ${
                    alert.severity === "critical"
                      ? "bg-red-50 border-red-200"
                      : alert.severity === "high"
                      ? "bg-orange-50 border-orange-200"
                      : "bg-yellow-50 border-yellow-200"
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {format(new Date(alert.created_at), "d MMM HH:mm", { locale: tr })}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">Alarm bulunmuyor</p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Veri Grafiği</h3>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value={1}>Son 1 saat</option>
            <option value={2}>Son 2 saat</option>
            <option value={4}>Son 4 saat</option>
            <option value={6}>Son 6 saat</option>
          </select>
        </div>
        {chartData.length > 0 ? (
          <SensorLineChart data={chartData} lines={getChartConfig()} height={350} />
        ) : (
          <div className="flex items-center justify-center h-[350px] text-gray-400">
            <p>Seçili zaman aralığında veri bulunamadı</p>
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Son Veriler</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Zaman</th>
                {device.device_type === "temperature_humidity" && (
                  <>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Sıcaklık</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Nem</th>
                  </>
                )}
                {device.device_type === "air_quality" && (
                  <>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">AQI</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Sıcaklık</th>
                  </>
                )}
                {device.device_type === "traffic" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Araç Sayısı</th>
                )}
                {device.device_type === "lighting" && (
                  <>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Işık (lux)</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Enerji (kWh)</th>
                  </>
                )}
                {device.device_type === "energy" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Enerji (kWh)</th>
                )}
              </tr>
            </thead>
            <tbody>
              {sensorData.slice(0, 10).map((data) => (
                <tr key={data.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {format(new Date(data.timestamp), "dd.MM.yyyy HH:mm:ss")}
                  </td>
                  {device.device_type === "temperature_humidity" && (
                    <>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">{data.temperature}°C</td>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">%{data.humidity}</td>
                    </>
                  )}
                  {device.device_type === "air_quality" && (
                    <>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">{data.air_quality}</td>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">{data.temperature}°C</td>
                    </>
                  )}
                  {device.device_type === "traffic" && (
                    <td className="py-3 px-4 text-sm text-right text-gray-900">{data.traffic_count}</td>
                  )}
                  {device.device_type === "lighting" && (
                    <>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">{data.light_level}</td>
                      <td className="py-3 px-4 text-sm text-right text-gray-900">{data.energy_consumption}</td>
                    </>
                  )}
                  {device.device_type === "energy" && (
                    <td className="py-3 px-4 text-sm text-right text-gray-900">{data.energy_consumption}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

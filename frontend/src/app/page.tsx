"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Cpu,
  Activity,
  Bell,
  Thermometer,
  Droplets,
  Wind,
  Zap,
  RefreshCw,
} from "lucide-react";
import StatCard from "@/components/StatCard";
import AlertCard from "@/components/AlertCard";
import { SensorAreaChart } from "@/components/Charts";
import { analyticsApi, alertApi, deviceApi } from "@/lib/api";
import type { DashboardStats, Alert, Device } from "@/types";

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [chartData, setChartData] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    try {
      const [dashboardStats, unresolvedAlerts, allDevices, dailyData] = await Promise.all([
        analyticsApi.getDashboard().catch(() => null),
        alertApi.getUnresolved().catch(() => []),
        deviceApi.getAll().catch(() => []),
        analyticsApi.getDaily(7).catch(() => []),
      ]);

      if (dashboardStats) setStats(dashboardStats);
      setAlerts(unresolvedAlerts);
      setDevices(allDevices);
      
      if (dailyData && dailyData.length > 0) {
        setChartData(dailyData.map((d: any) => ({
          date: d.date?.split("-").slice(1).join("/") || "",
          temperature: d.avg_temperature || 0,
          humidity: d.avg_humidity || 0,
          air_quality: d.avg_air_quality || 0,
        })));
      }
    } catch (error) {
      console.error("Veri yükleme hatası:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    
    const interval = setInterval(() => {
      fetchData();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchData]);

  const handleResolveAlert = async (id: number) => {
    try {
      await alertApi.resolve(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (error) {
      console.error("Alarm çözümleme hatası:", error);
    }
  };

  const handleRefresh = () => {
    fetchData(true);
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Akıllı şehir IoT sistemine genel bakış</p>
        </div>
        <button 
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Yenileniyor...' : 'Yenile'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Toplam Cihaz"
          value={stats?.total_devices ?? devices.length}
          icon={Cpu}
          iconColor="text-primary-600"
          iconBgColor="bg-primary-100"
        />
        <StatCard
          title="Aktif Cihaz"
          value={stats?.active_devices ?? devices.filter((d) => d.status === "active").length}
          icon={Activity}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
        />
        <StatCard
          title="Açık Alarm"
          value={stats?.unresolved_alerts ?? alerts.length}
          icon={Bell}
          iconColor="text-red-600"
          iconBgColor="bg-red-100"
        />
        <StatCard
          title="Ort. Sıcaklık"
          value={stats?.avg_temperature ? `${stats.avg_temperature}°C` : "-- °C"}
          icon={Thermometer}
          iconColor="text-orange-600"
          iconBgColor="bg-orange-100"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
            <Droplets className="w-7 h-7 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Ortalama Nem</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats?.avg_humidity ? `%${stats.avg_humidity}` : "--%"}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center">
            <Wind className="w-7 h-7 text-green-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Hava Kalitesi (AQI)</p>
            <p className="text-2xl font-bold text-gray-900">
              {stats?.avg_air_quality ? Math.round(stats.avg_air_quality) : "--"}
            </p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="w-14 h-14 bg-yellow-100 rounded-xl flex items-center justify-center">
            <Zap className="w-7 h-7 text-yellow-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Aktif Sensör</p>
            <p className="text-2xl font-bold text-gray-900">{devices.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h2 className="card-header">Haftalık Sensör Verileri</h2>
          {chartData.length > 0 ? (
            <SensorAreaChart
              data={chartData}
              areas={[
                { dataKey: "temperature", color: "#f97316", name: "Sıcaklık (°C)" },
                { dataKey: "humidity", color: "#3b82f6", name: "Nem (%)" },
              ]}
              height={320}
            />
          ) : (
            <div className="flex items-center justify-center h-[320px] text-gray-400">
              <div className="text-center">
                <Activity className="w-12 h-12 mx-auto mb-2" />
                <p>Henüz yeterli veri yok</p>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-header flex items-center justify-between">
            <span>Son Alarmlar</span>
            <span className="text-sm font-normal text-gray-500">
              {alerts.length} açık
            </span>
          </h2>
          <div className="space-y-3 max-h-[320px] overflow-y-auto">
            {alerts.length > 0 ? (
              alerts.slice(0, 5).map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  onResolve={handleResolveAlert}
                />
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Bell className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>Açık alarm bulunmuyor</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-header">Cihaz Durumları</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Cihaz
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Tip
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Konum
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Durum
                </th>
              </tr>
            </thead>
            <tbody>
              {devices.slice(0, 5).map((device) => (
                <tr 
                  key={device.id} 
                  className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => router.push(`/devices/${device.id}`)}
                >
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-gray-900">{device.name}</p>
                      <p className="text-sm text-gray-500">{device.device_id}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {device.device_type === "temperature_humidity" ? "Sıcaklık/Nem" :
                     device.device_type === "air_quality" ? "Hava Kalitesi" :
                     device.device_type === "traffic" ? "Trafik" :
                     device.device_type === "lighting" ? "Aydınlatma" :
                     device.device_type === "energy" ? "Enerji" : device.device_type}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {device.location_name || "-"}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`status-badge ${
                        device.status === "active"
                          ? "status-active"
                          : device.status === "error"
                          ? "status-error"
                          : "status-inactive"
                      }`}
                    >
                      {device.status === "active"
                        ? "Aktif"
                        : device.status === "error"
                        ? "Hata"
                        : "Pasif"}
                    </span>
                  </td>
                </tr>
              ))}
              {devices.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-500">
                    Henüz cihaz kaydedilmemiş
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

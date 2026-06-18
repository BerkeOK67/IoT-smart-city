"use client";

import { useEffect, useState, useCallback } from "react";
import { BarChart3, RefreshCw } from "lucide-react";
import { SensorAreaChart, SensorBarChart } from "@/components/Charts";
import { analyticsApi } from "@/lib/api";

export default function AnalyticsPage() {
  const [dailyData, setDailyData] = useState<Array<Record<string, unknown>>>([]);
  const [alertsTrend, setAlertsTrend] = useState<Array<Record<string, unknown>>>([]);
  const [energyData, setEnergyData] = useState<{
    total_consumption: number;
    daily_average: number;
    daily_data: Array<Record<string, unknown>>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [daily, alerts, energy] = await Promise.all([
        analyticsApi.getDaily(7).catch(() => []),
        analyticsApi.getAlertsTrend(7).catch(() => []),
        analyticsApi.getEnergyConsumption(30).catch(() => null),
      ]);

      setDailyData(daily);
      setAlertsTrend(alerts);
      setEnergyData(energy);
    } catch (error) {
      console.error("Analitik verisi yükleme hatası:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
          <h1 className="text-2xl font-bold text-gray-900">Analitik</h1>
          <p className="text-gray-500">Veri analizi ve trendler</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="card-header">Haftalık Sıcaklık ve Nem Trendi</h2>
          {dailyData.length > 0 ? (
            <SensorAreaChart
              data={dailyData}
              areas={[
                { dataKey: "avg_temperature", color: "#f97316", name: "Ort. Sıcaklık" },
                { dataKey: "avg_humidity", color: "#3b82f6", name: "Ort. Nem" },
              ]}
              height={300}
            />
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-400">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-2" />
                <p>Veri bulunamadı</p>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-header">Alarm Trendi</h2>
          {alertsTrend.length > 0 ? (
            <SensorBarChart
              data={alertsTrend}
              bars={[
                { dataKey: "critical", color: "#ef4444", name: "Kritik" },
                { dataKey: "high", color: "#f97316", name: "Yüksek" },
                { dataKey: "medium", color: "#eab308", name: "Orta" },
                { dataKey: "low", color: "#3b82f6", name: "Düşük" },
              ]}
              height={300}
            />
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-400">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-2" />
                <p>Alarm verisi bulunamadı</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="card-header">Enerji Tüketimi (Son 30 Gün)</h2>
        {energyData ? (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-green-600">Toplam Tüketim</p>
                <p className="text-2xl font-bold text-green-700">
                  {energyData.total_consumption} kWh
                </p>
              </div>
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-sm text-blue-600">Günlük Ortalama</p>
                <p className="text-2xl font-bold text-blue-700">
                  {energyData.daily_average} kWh
                </p>
              </div>
            </div>
            <SensorAreaChart
              data={energyData.daily_data}
              areas={[
                { dataKey: "consumption", color: "#10b981", name: "Tüketim (kWh)" },
              ]}
              height={300}
            />
          </>
        ) : (
          <div className="flex items-center justify-center h-[300px] text-gray-400">
            <div className="text-center">
              <BarChart3 className="w-12 h-12 mx-auto mb-2" />
              <p>Enerji verisi bulunamadı</p>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-header">Hava Kalitesi Trendi</h2>
        {dailyData.length > 0 ? (
          <SensorAreaChart
            data={dailyData}
            areas={[
              { dataKey: "avg_air_quality", color: "#8b5cf6", name: "Ort. AQI" },
            ]}
            height={300}
          />
        ) : (
          <div className="flex items-center justify-center h-[300px] text-gray-400">
            <div className="text-center">
              <BarChart3 className="w-12 h-12 mx-auto mb-2" />
              <p>Hava kalitesi verisi bulunamadı</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

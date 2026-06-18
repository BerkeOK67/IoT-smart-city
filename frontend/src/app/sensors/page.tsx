"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Thermometer,
  Wind,
  Car,
  Lightbulb,
  Zap,
  RefreshCw,
  ArrowLeft,
  Activity,
  Droplets,
} from "lucide-react";
import { SensorLineChart, SensorAreaChart } from "@/components/Charts";
import { sensorApi, deviceApi } from "@/lib/api";
import type { SensorData, Device } from "@/types";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

type Category =
  | "all"
  | "temperature_humidity"
  | "air_quality"
  | "traffic"
  | "lighting"
  | "energy";

interface CategoryConfig {
  id: Category;
  label: string;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  deviceTypes: string[];
  metrics: string[];
}

const categories: CategoryConfig[] = [
  {
    id: "temperature_humidity",
    label: "Sıcaklık ve Nem",
    description: "Çevresel sıcaklık ve nem ölçümleri",
    icon: Thermometer,
    color: "text-orange-500",
    bgColor: "bg-orange-50 border-orange-200 hover:bg-orange-100",
    deviceTypes: ["temperature_humidity", "air_quality"],
    metrics: ["temperature", "humidity"],
  },
  {
    id: "air_quality",
    label: "Hava Kalitesi",
    description: "AQI ve hava kirlilik değerleri",
    icon: Wind,
    color: "text-blue-500",
    bgColor: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    deviceTypes: ["air_quality"],
    metrics: ["air_quality"],
  },
  {
    id: "traffic",
    label: "Trafik",
    description: "Araç sayımı ve yoğunluk verileri",
    icon: Car,
    color: "text-purple-500",
    bgColor: "bg-purple-50 border-purple-200 hover:bg-purple-100",
    deviceTypes: ["traffic"],
    metrics: ["traffic_count"],
  },
  {
    id: "lighting",
    label: "Aydınlatma",
    description: "Işık seviyesi ve kontrol verileri",
    icon: Lightbulb,
    color: "text-yellow-600",
    bgColor: "bg-yellow-50 border-yellow-200 hover:bg-yellow-100",
    deviceTypes: ["lighting"],
    metrics: ["light_level"],
  },
  {
    id: "energy",
    label: "Enerji Tüketimi",
    description: "Elektrik tüketim ve dağıtım verileri",
    icon: Zap,
    color: "text-green-500",
    bgColor: "bg-green-50 border-green-200 hover:bg-green-100",
    deviceTypes: ["energy", "lighting"],
    metrics: ["energy_consumption"],
  },
];

export default function SensorsPage() {
  const [sensorData, setSensorData] = useState<SensorData[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState(2);

  const fetchData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [dataList, deviceList] = await Promise.all([
        sensorApi.getLatest(100, timeRange),
        deviceApi.getAll(),
      ]);
      setSensorData(dataList);
      setDevices(deviceList);
    } catch (error) {
      console.error("Veri yükleme hatası:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const interval = setInterval(() => fetchData(), 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const getCategoryDevices = (category: CategoryConfig) => {
    return devices.filter((d) => category.deviceTypes.includes(d.device_type));
  };

  const getCategorySensorData = (category: CategoryConfig) => {
    const categoryDeviceIds = getCategoryDevices(category).map((d) => d.id);
    return sensorData.filter((sd) => categoryDeviceIds.includes(sd.device_id));
  };

  const getLatestAverages = (category: CategoryConfig) => {
    const data = getCategorySensorData(category);
    if (data.length === 0) return null;

    const metrics: Record<string, number[]> = {};
    category.metrics.forEach((m) => (metrics[m] = []));

    data.slice(0, 50).forEach((d) => {
      category.metrics.forEach((m) => {
        const value = (d as any)[m];
        if (value !== null && value !== undefined) {
          metrics[m].push(value);
        }
      });
    });

    const averages: Record<string, number> = {};
    Object.entries(metrics).forEach(([key, values]) => {
      if (values.length > 0) {
        averages[key] = values.reduce((a, b) => a + b, 0) / values.length;
      }
    });

    return averages;
  };

  const selectedCategoryConfig = categories.find(
    (c) => c.id === selectedCategory
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (selectedCategory === "all") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Sensör Verileri</h1>
            <p className="text-gray-500">
              Kategori seçerek detaylı verileri görüntüleyin
            </p>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => {
            const Icon = category.icon;
            const categoryDevices = getCategoryDevices(category);
            const averages = getLatestAverages(category);
            const latestDataCount = getCategorySensorData(category).length;

            return (
              <div
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`card border-2 cursor-pointer transition-all ${category.bgColor}`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-14 h-14 rounded-xl bg-white flex items-center justify-center shadow-sm`}
                  >
                    <Icon className={`w-7 h-7 ${category.color}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {category.label}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200/50">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">
                      {categoryDevices.length} cihaz
                    </span>
                    <span className="text-gray-500">
                      {latestDataCount} veri noktası
                    </span>
                  </div>

                  {averages && Object.keys(averages).length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {category.id === "temperature_humidity" && (
                        <>
                          {averages.temperature !== undefined && (
                            <div className="bg-white/60 rounded-lg p-2">
                              <p className="text-xs text-gray-500">Ort. Sıcaklık</p>
                              <p className="text-lg font-bold text-orange-600">
                                {averages.temperature.toFixed(1)}°C
                              </p>
                            </div>
                          )}
                          {averages.humidity !== undefined && (
                            <div className="bg-white/60 rounded-lg p-2">
                              <p className="text-xs text-gray-500">Ort. Nem</p>
                              <p className="text-lg font-bold text-blue-600">
                                %{averages.humidity.toFixed(1)}
                              </p>
                            </div>
                          )}
                        </>
                      )}
                      {category.id === "air_quality" &&
                        averages.air_quality !== undefined && (
                          <div className="bg-white/60 rounded-lg p-2 col-span-2">
                            <p className="text-xs text-gray-500">Ort. AQI</p>
                            <p className="text-lg font-bold text-blue-600">
                              {Math.round(averages.air_quality)}
                            </p>
                          </div>
                        )}
                      {category.id === "traffic" &&
                        averages.traffic_count !== undefined && (
                          <div className="bg-white/60 rounded-lg p-2 col-span-2">
                            <p className="text-xs text-gray-500">Ort. Araç/Saat</p>
                            <p className="text-lg font-bold text-purple-600">
                              {Math.round(averages.traffic_count)}
                            </p>
                          </div>
                        )}
                      {category.id === "lighting" &&
                        averages.light_level !== undefined && (
                          <div className="bg-white/60 rounded-lg p-2 col-span-2">
                            <p className="text-xs text-gray-500">Ort. Işık</p>
                            <p className="text-lg font-bold text-yellow-600">
                              {Math.round(averages.light_level)} lux
                            </p>
                          </div>
                        )}
                      {category.id === "energy" &&
                        averages.energy_consumption !== undefined && (
                          <div className="bg-white/60 rounded-lg p-2 col-span-2">
                            <p className="text-xs text-gray-500">Ort. Tüketim</p>
                            <p className="text-lg font-bold text-green-600">
                              {averages.energy_consumption.toFixed(2)} kWh
                            </p>
                          </div>
                        )}
                    </div>
                  )}
                </div>

                <div className="mt-4 text-right">
                  <span className={`text-sm font-medium ${category.color}`}>
                    Detayları Gör →
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card">
          <h2 className="card-header flex items-center gap-2">
            <Activity className="w-5 h-5 text-gray-500" />
            Son Tüm Sensör Okumaları
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Zaman
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Cihaz
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                    Kategori
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                    Değer
                  </th>
                </tr>
              </thead>
              <tbody>
                {sensorData.slice(0, 15).map((data) => {
                  const device = devices.find((d) => d.id === data.device_id);
                  const category = categories.find((c) =>
                    c.deviceTypes.includes(device?.device_type || "")
                  );
                  const Icon = category?.icon || Activity;

                  let displayValue = "-";
                  if (data.temperature !== null && data.temperature !== undefined) {
                    displayValue = `${data.temperature}°C`;
                    if (data.humidity !== null && data.humidity !== undefined) {
                      displayValue += ` / %${data.humidity}`;
                    }
                  } else if (data.air_quality !== null && data.air_quality !== undefined) {
                    displayValue = `AQI ${Math.round(data.air_quality)}`;
                  } else if (data.traffic_count !== null && data.traffic_count !== undefined) {
                    displayValue = `${data.traffic_count} araç`;
                  } else if (data.light_level !== null && data.light_level !== undefined) {
                    displayValue = `${Math.round(data.light_level)} lux`;
                  } else if (
                    data.energy_consumption !== null &&
                    data.energy_consumption !== undefined
                  ) {
                    displayValue = `${data.energy_consumption} kWh`;
                  }

                  return (
                    <tr
                      key={data.id}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {format(new Date(data.timestamp), "dd.MM.yyyy HH:mm:ss")}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">
                        {device?.name || `Cihaz #${data.device_id}`}
                      </td>
                      <td className="py-3 px-4">
                        {category && (
                          <span
                            className={`inline-flex items-center gap-1 text-sm ${category.color}`}
                          >
                            <Icon className="w-4 h-4" />
                            {category.label}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-medium text-gray-900">
                        {displayValue}
                      </td>
                    </tr>
                  );
                })}
                {sensorData.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      <Activity className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      Henüz sensör verisi yok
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

  const categoryDevices = getCategoryDevices(selectedCategoryConfig!);
  const categoryData = getCategorySensorData(selectedCategoryConfig!);

  const chartData = [...categoryData]
    .slice(0, 50)
    .reverse()
    .map((d) => ({
      time: format(new Date(d.timestamp), "HH:mm"),
      temperature: d.temperature ?? 0,
      humidity: d.humidity ?? 0,
      air_quality: d.air_quality ?? 0,
      traffic_count: d.traffic_count ?? 0,
      light_level: d.light_level ?? 0,
      energy_consumption: d.energy_consumption ?? 0,
    }));

  const getChartConfig = () => {
    switch (selectedCategory) {
      case "temperature_humidity":
        return [
          { dataKey: "temperature", color: "#f97316", name: "Sıcaklık (°C)" },
          { dataKey: "humidity", color: "#3b82f6", name: "Nem (%)" },
        ];
      case "air_quality":
        return [
          { dataKey: "air_quality", color: "#3b82f6", name: "Hava Kalitesi (AQI)" },
        ];
      case "traffic":
        return [
          { dataKey: "traffic_count", color: "#8b5cf6", name: "Araç Sayısı" },
        ];
      case "lighting":
        return [
          { dataKey: "light_level", color: "#ca8a04", name: "Işık Seviyesi (lux)" },
        ];
      case "energy":
        return [
          { dataKey: "energy_consumption", color: "#10b981", name: "Enerji (kWh)" },
        ];
      default:
        return [];
    }
  };

  const Icon = selectedCategoryConfig!.icon;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedCategory("all")}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl ${selectedCategoryConfig!.bgColor.split(" ")[0]} flex items-center justify-center`}
            >
              <Icon className={`w-6 h-6 ${selectedCategoryConfig!.color}`} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {selectedCategoryConfig!.label}
              </h1>
              <p className="text-gray-500">
                {categoryDevices.length} cihazdan {categoryData.length} veri
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value={1}>Son 1 saat</option>
            <option value={2}>Son 2 saat</option>
            <option value={4}>Son 4 saat</option>
            <option value={6}>Son 6 saat</option>
          </select>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
            Yenile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {categoryDevices.map((device) => {
          const deviceData = categoryData.filter(
            (d) => d.device_id === device.id
          );
          const latestData = deviceData[0];

          let displayValue = "-";
          if (latestData) {
            if (selectedCategory === "temperature_humidity") {
              displayValue = `${latestData.temperature ?? "-"}°C / %${latestData.humidity ?? "-"}`;
            } else if (selectedCategory === "air_quality") {
              displayValue = `AQI ${Math.round(latestData.air_quality ?? 0)}`;
            } else if (selectedCategory === "traffic") {
              displayValue = `${latestData.traffic_count ?? 0} araç`;
            } else if (selectedCategory === "lighting") {
              displayValue = `${Math.round(latestData.light_level ?? 0)} lux`;
            } else if (selectedCategory === "energy") {
              displayValue = `${latestData.energy_consumption ?? 0} kWh`;
            }
          }

          return (
            <div
              key={device.id}
              className="card bg-white"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 truncate">
                  {device.name}
                </h4>
                <span
                  className={`w-2 h-2 rounded-full ${
                    device.status === "active" ? "bg-green-500" : "bg-gray-300"
                  }`}
                />
              </div>
              <p className="text-sm text-gray-500">{device.location_name}</p>
              <div className="mt-3 pt-3 border-t">
                <p
                  className={`text-xl font-bold ${selectedCategoryConfig!.color}`}
                >
                  {displayValue}
                </p>
                {latestData && (
                  <p className="text-xs text-gray-400 mt-1">
                    {format(new Date(latestData.timestamp), "HH:mm:ss")}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2 className="card-header">Zaman Serisi</h2>
        {chartData.length > 0 ? (
          <SensorLineChart data={chartData} lines={getChartConfig()} height={350} />
        ) : (
          <div className="flex items-center justify-center h-[350px] text-gray-400">
            Veri bulunamadı
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-header">Detaylı Veriler</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Zaman
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Cihaz
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                  Konum
                </th>
                {selectedCategory === "temperature_humidity" && (
                  <>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                      Sıcaklık
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                      Nem
                    </th>
                  </>
                )}
                {selectedCategory === "air_quality" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                    AQI
                  </th>
                )}
                {selectedCategory === "traffic" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                    Araç Sayısı
                  </th>
                )}
                {selectedCategory === "lighting" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                    Işık (lux)
                  </th>
                )}
                {selectedCategory === "energy" && (
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">
                    Enerji (kWh)
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {categoryData.slice(0, 20).map((data) => {
                const device = devices.find((d) => d.id === data.device_id);

                return (
                  <tr
                    key={data.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {format(new Date(data.timestamp), "dd.MM.yyyy HH:mm:ss")}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">
                      {device?.name || `Cihaz #${data.device_id}`}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {device?.location_name || "-"}
                    </td>
                    {selectedCategory === "temperature_humidity" && (
                      <>
                        <td className="py-3 px-4 text-sm text-right text-gray-900">
                          {data.temperature !== null ? `${data.temperature}°C` : "-"}
                        </td>
                        <td className="py-3 px-4 text-sm text-right text-gray-900">
                          {data.humidity !== null ? `%${data.humidity}` : "-"}
                        </td>
                      </>
                    )}
                    {selectedCategory === "air_quality" && (
                      <td className="py-3 px-4 text-sm text-right text-gray-900">
                        {data.air_quality !== null
                          ? Math.round(data.air_quality)
                          : "-"}
                      </td>
                    )}
                    {selectedCategory === "traffic" && (
                      <td className="py-3 px-4 text-sm text-right text-gray-900">
                        {data.traffic_count !== null ? data.traffic_count : "-"}
                      </td>
                    )}
                    {selectedCategory === "lighting" && (
                      <td className="py-3 px-4 text-sm text-right text-gray-900">
                        {data.light_level !== null
                          ? Math.round(data.light_level)
                          : "-"}
                      </td>
                    )}
                    {selectedCategory === "energy" && (
                      <td className="py-3 px-4 text-sm text-right text-gray-900">
                        {data.energy_consumption !== null
                          ? data.energy_consumption
                          : "-"}
                      </td>
                    )}
                  </tr>
                );
              })}
              {categoryData.length === 0 && (
                <tr>
                  <td
                    colSpan={selectedCategory === "temperature_humidity" ? 5 : 4}
                    className="py-8 text-center text-gray-500"
                  >
                    <Activity className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                    Bu kategoride veri bulunamadı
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

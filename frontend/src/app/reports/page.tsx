"use client";

import { useEffect, useState, useCallback } from "react";
import { FileText, Download, Calendar, RefreshCw } from "lucide-react";
import { reportApi } from "@/lib/api";
import { toast } from "@/components/Toast";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function ReportsPage() {
  const [dailySummary, setDailySummary] = useState<Record<string, unknown> | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [daily, weekly] = await Promise.all([
        reportApi.getDailySummary().catch(() => null),
        reportApi.getWeeklySummary().catch(() => null),
      ]);

      setDailySummary(daily);
      setWeeklySummary(weekly);
    } catch (error) {
      console.error("Rapor verisi yükleme hatası:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDownload = () => {
    toast.info("Rapor indirme özelliği yakında aktif olacak");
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
          <h1 className="text-2xl font-bold text-gray-900">Raporlar</h1>
          <p className="text-gray-500">Sistem raporları ve özetler</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
            Yenile
          </button>
          <button onClick={handleDownload} className="btn-primary flex items-center gap-2">
            <Download className="w-5 h-5" />
            Rapor İndir
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Günlük Özet</h2>
              <p className="text-sm text-gray-500">
                {dailySummary?.date
                  ? format(new Date(dailySummary.date as string), "d MMMM yyyy", { locale: tr })
                  : "Bugün"}
              </p>
            </div>
          </div>

          {dailySummary ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Veri Okuma</p>
                  <p className="text-xl font-bold text-gray-900">
                    {(dailySummary.total_readings as number) ?? 0}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Aktif Cihaz</p>
                  <p className="text-xl font-bold text-gray-900">
                    {(dailySummary.active_devices as number) ?? 0}
                  </p>
                </div>
              </div>

              <div className="bg-orange-50 rounded-lg p-4">
                <p className="text-sm text-orange-600">Sıcaklık</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-orange-700">
                    {(dailySummary.temperature as Record<string, number>)?.average ?? "--"}°C
                  </span>
                  <span className="text-sm text-orange-600">
                    (Min: {(dailySummary.temperature as Record<string, number>)?.min ?? "--"}° / Max:{" "}
                    {(dailySummary.temperature as Record<string, number>)?.max ?? "--"}°)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-600">Ort. Nem</p>
                  <p className="text-xl font-bold text-blue-700">
                    %{(dailySummary.humidity_average as number) ?? "--"}
                  </p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-sm text-green-600">Hava Kalitesi</p>
                  <p className="text-xl font-bold text-green-700">
                    {(dailySummary.air_quality_average as number) ?? "--"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-yellow-50 rounded-lg p-4">
                  <p className="text-sm text-yellow-600">Enerji Tüketimi</p>
                  <p className="text-xl font-bold text-yellow-700">
                    {(dailySummary.total_energy_consumption as number) ?? 0} kWh
                  </p>
                </div>
                <div className="bg-red-50 rounded-lg p-4">
                  <p className="text-sm text-red-600">Alarmlar</p>
                  <p className="text-xl font-bold text-red-700">
                    {(dailySummary.total_alerts as number) ?? 0}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>Günlük özet verisi bulunamadı</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Haftalık Özet</h2>
              <p className="text-sm text-gray-500">Son 7 gün</p>
            </div>
          </div>

          {weeklySummary ? (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-sm text-gray-500">Toplam Okuma</p>
                    <p className="text-xl font-bold text-gray-900">
                      {(weeklySummary.summary as Record<string, number>)?.total_readings ?? 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Toplam Alarm</p>
                    <p className="text-xl font-bold text-gray-900">
                      {(weeklySummary.summary as Record<string, number>)?.total_alerts ?? 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Toplam Enerji</p>
                    <p className="text-xl font-bold text-gray-900">
                      {(weeklySummary.summary as Record<string, number>)?.total_energy ?? 0} kWh
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Günlük Detaylar</p>
                <div className="max-h-[300px] overflow-y-auto space-y-2">
                  {((weeklySummary.daily_data as Array<Record<string, unknown>>) || []).map(
                    (day, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
                      >
                        <span className="text-sm font-medium text-gray-900">
                          {format(new Date(day.date as string), "d MMM", { locale: tr })}
                        </span>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>{(day.avg_temperature as number) ?? "--"}°C</span>
                          <span>{(day.readings as number) ?? 0} okuma</span>
                          <span className="text-red-600">{(day.alerts as number) ?? 0} alarm</span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>Haftalık özet verisi bulunamadı</p>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="card-header">Rapor Şablonları</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-left">
            <FileText className="w-8 h-8 text-primary-600 mb-2" />
            <h3 className="font-medium text-gray-900">Günlük Rapor</h3>
            <p className="text-sm text-gray-500">Günlük sensör ve alarm özeti</p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-left">
            <FileText className="w-8 h-8 text-green-600 mb-2" />
            <h3 className="font-medium text-gray-900">Haftalık Rapor</h3>
            <p className="text-sm text-gray-500">Haftalık trend analizi</p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-left">
            <FileText className="w-8 h-8 text-purple-600 mb-2" />
            <h3 className="font-medium text-gray-900">Cihaz Raporu</h3>
            <p className="text-sm text-gray-500">Cihaz bazlı detaylı rapor</p>
          </button>
        </div>
      </div>
    </div>
  );
}

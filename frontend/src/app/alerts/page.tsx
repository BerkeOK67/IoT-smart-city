"use client";

import { useEffect, useState } from "react";
import { Bell, Filter, CheckCircle, RefreshCw } from "lucide-react";
import AlertCard from "@/components/AlertCard";
import { alertApi } from "@/lib/api";
import { toast } from "@/components/Toast";
import type { Alert, AlertSeverity } from "@/types";

const severityFilters: { value: AlertSeverity | ""; label: string }[] = [
  { value: "", label: "Tüm Seviyeler" },
  { value: "critical", label: "Kritik" },
  { value: "high", label: "Yüksek" },
  { value: "medium", label: "Orta" },
  { value: "low", label: "Düşük" },
];

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "">("");
  const [showResolved, setShowResolved] = useState(false);

  const fetchAlerts = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const params: Record<string, unknown> = {};
      if (severityFilter) params.severity = severityFilter;
      if (!showResolved) params.is_resolved = false;

      const data = await alertApi.getAll(params);
      setAlerts(data);
    } catch (error) {
      console.error("Alarm listesi yükleme hatası:", error);
      toast.error("Alarmlar yüklenirken hata oluştu");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [severityFilter, showResolved]);

  useEffect(() => {
    const interval = setInterval(() => fetchAlerts(), 30000);
    return () => clearInterval(interval);
  }, [severityFilter, showResolved]);

  const handleResolve = async (id: number) => {
    try {
      await alertApi.resolve(id);
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, is_resolved: true, resolved_at: new Date().toISOString() } : a
        )
      );
      toast.success("Alarm çözüldü olarak işaretlendi");
    } catch (error) {
      console.error("Alarm çözümleme hatası:", error);
      toast.error("Alarm çözümlenirken hata oluştu");
    }
  };

  const stats = {
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === "critical" && !a.is_resolved).length,
    high: alerts.filter((a) => a.severity === "high" && !a.is_resolved).length,
    unresolved: alerts.filter((a) => !a.is_resolved).length,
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
          <h1 className="text-2xl font-bold text-gray-900">Alarmlar</h1>
          <p className="text-gray-500">Sistem alarmları ve bildirimler</p>
        </div>
        <button
          onClick={() => fetchAlerts(true)}
          disabled={refreshing}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
          Yenile
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gray-50 flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
            <Bell className="w-6 h-6 text-gray-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Toplam</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
        </div>
        <div className="card bg-red-50 flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
            <Bell className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="text-sm text-red-600">Kritik</p>
            <p className="text-2xl font-bold text-red-700">{stats.critical}</p>
          </div>
        </div>
        <div className="card bg-orange-50 flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
            <Bell className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <p className="text-sm text-orange-600">Yüksek</p>
            <p className="text-2xl font-bold text-orange-700">{stats.high}</p>
          </div>
        </div>
        <div className="card bg-green-50 flex items-center gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
            <CheckCircle className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-sm text-green-600">Çözülmemiş</p>
            <p className="text-2xl font-bold text-green-700">{stats.unresolved}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex gap-3">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as AlertSeverity | "")}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {severityFilters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-600">Çözülmüş alarmları göster</span>
          </label>
        </div>
      </div>

      <div className="space-y-3">
        {alerts.length > 0 ? (
          alerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} onResolve={handleResolve} />
          ))
        ) : (
          <div className="card text-center py-12">
            <Bell className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500">
              {severityFilter ? "Bu seviyede alarm bulunmuyor" : "Henüz alarm oluşmamış"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

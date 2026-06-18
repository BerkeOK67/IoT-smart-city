"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle, Clock, X, ExternalLink } from "lucide-react";
import type { Alert, AlertSeverity } from "@/types";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface AlertCardProps {
  alert: Alert;
  onResolve?: (id: number) => void;
  showDeviceLink?: boolean;
}

const severityConfig: Record<
  AlertSeverity,
  { bg: string; text: string; icon: string; border: string }
> = {
  low: { bg: "bg-blue-50", text: "text-blue-700", icon: "text-blue-500", border: "border-blue-200" },
  medium: { bg: "bg-yellow-50", text: "text-yellow-700", icon: "text-yellow-500", border: "border-yellow-200" },
  high: { bg: "bg-orange-50", text: "text-orange-700", icon: "text-orange-500", border: "border-orange-200" },
  critical: { bg: "bg-red-50", text: "text-red-700", icon: "text-red-500", border: "border-red-200" },
};

const severityLabels: Record<AlertSeverity, string> = {
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
  critical: "Kritik",
};

export default function AlertCard({ alert, onResolve, showDeviceLink = true }: AlertCardProps) {
  const router = useRouter();
  const config = severityConfig[alert.severity];

  const handleDeviceClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/devices/${alert.device_id}`);
  };

  return (
    <div
      className={`${config.bg} border ${config.border} rounded-lg p-4 ${
        alert.is_resolved ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className={`w-5 h-5 ${config.icon} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.text}`}
            >
              {severityLabels[alert.severity]}
            </span>
            {alert.is_resolved && (
              <span className="flex items-center gap-1 text-xs text-green-600">
                <CheckCircle className="w-3 h-3" />
                Çözüldü
              </span>
            )}
            {showDeviceLink && alert.device_id && (
              <button
                onClick={handleDeviceClick}
                className="flex items-center gap-1 text-xs text-gray-600 hover:text-primary-600 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                Cihaz #{alert.device_id}
              </button>
            )}
          </div>
          <p className={`font-medium ${config.text}`}>{alert.message}</p>
          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 flex-wrap">
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {format(new Date(alert.created_at), "d MMM yyyy HH:mm", {
                locale: tr,
              })}
            </span>
            {alert.actual_value !== undefined && alert.threshold_value !== undefined && (
              <span>
                Değer: {alert.actual_value} (Eşik: {alert.threshold_value})
              </span>
            )}
          </div>
        </div>
        {!alert.is_resolved && onResolve && (
          <button
            onClick={() => onResolve(alert.id)}
            className="p-1.5 hover:bg-white/50 rounded-lg transition-colors"
            title="Çözüldü olarak işaretle"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        )}
      </div>
    </div>
  );
}

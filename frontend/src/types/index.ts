export interface Device {
  id: number;
  device_id: string;
  name: string;
  device_type: DeviceType;
  status: DeviceStatus;
  location_name?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_seen?: string;
}

export type DeviceType =
  | "temperature_humidity"
  | "air_quality"
  | "traffic"
  | "lighting"
  | "energy";

export type DeviceStatus = "active" | "inactive" | "maintenance" | "error";

export interface SensorData {
  id: number;
  device_id: number;
  temperature?: number;
  humidity?: number;
  air_quality?: number;
  traffic_count?: number;
  light_level?: number;
  energy_consumption?: number;
  raw_data?: Record<string, unknown>;
  timestamp: string;
  created_at: string;
}

export interface Alert {
  id: number;
  device_id: number;
  alert_type: AlertType;
  severity: AlertSeverity;
  message: string;
  threshold_value?: number;
  actual_value?: number;
  is_resolved: boolean;
  resolved_at?: string;
  created_at: string;
}

export type AlertType =
  | "high_temperature"
  | "low_humidity"
  | "poor_air_quality"
  | "high_traffic"
  | "device_offline"
  | "high_energy"
  | "sensor_error";

export type AlertSeverity = "low" | "medium" | "high" | "critical";

export interface DashboardStats {
  total_devices: number;
  active_devices: number;
  total_alerts: number;
  unresolved_alerts: number;
  avg_temperature?: number;
  avg_humidity?: number;
  avg_air_quality?: number;
}

export interface ChartData {
  date: string;
  value: number;
  [key: string]: string | number;
}

export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  role: "admin" | "operator" | "viewer";
  is_active: boolean;
}

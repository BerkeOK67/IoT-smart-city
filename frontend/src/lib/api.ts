import axios from "axios";
import type { Device, SensorData, Alert, DashboardStats } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const deviceApi = {
  getAll: async (params?: { status?: string; device_type?: string }) => {
    const response = await api.get<Device[]>("/devices/", { params });
    return response.data;
  },

  getById: async (id: number) => {
    const response = await api.get<Device>(`/devices/${id}`);
    return response.data;
  },

  create: async (device: Partial<Device>) => {
    const response = await api.post<Device>("/devices/", device);
    return response.data;
  },

  update: async (id: number, device: Partial<Device>) => {
    const response = await api.put<Device>(`/devices/${id}`, device);
    return response.data;
  },

  delete: async (id: number) => {
    await api.delete(`/devices/${id}`);
  },

  getStats: async () => {
    const response = await api.get("/devices/stats/summary");
    return response.data;
  },
};

export const sensorApi = {
  getLatest: async (limit = 100, hours = 2, deviceId?: number) => {
    const params: Record<string, unknown> = { limit, hours };
    if (deviceId) params.device_id = deviceId;
    const response = await api.get<SensorData[]>("/sensors/latest", { params });
    return response.data;
  },

  getDeviceData: async (deviceId: number, hours = 2) => {
    const response = await api.get<SensorData[]>(`/sensors/device/${deviceId}`, {
      params: { hours },
    });
    return response.data;
  },

  getAverages: async (hours = 24, deviceId?: number) => {
    const params: Record<string, unknown> = { hours };
    if (deviceId) params.device_id = deviceId;
    const response = await api.get("/sensors/averages", { params });
    return response.data;
  },

  getHistory: async (deviceId: number, metric: string, days = 7) => {
    const response = await api.get(`/sensors/history`, {
      params: { device_id: deviceId, metric, days },
    });
    return response.data;
  },
};

export const alertApi = {
  getAll: async (params?: {
    severity?: string;
    is_resolved?: boolean;
  }) => {
    const response = await api.get<Alert[]>("/alerts/", { params });
    return response.data;
  },

  getUnresolved: async () => {
    const response = await api.get<Alert[]>("/alerts/unresolved");
    return response.data;
  },

  resolve: async (id: number) => {
    const response = await api.patch<Alert>(`/alerts/${id}/resolve`);
    return response.data;
  },

  getStats: async () => {
    const response = await api.get("/alerts/stats/summary");
    return response.data;
  },
};

export const analyticsApi = {
  getDashboard: async (): Promise<DashboardStats> => {
    const response = await api.get<DashboardStats>("/analytics/dashboard");
    return response.data;
  },

  getHourly: async (deviceId: number, hours = 24) => {
    const response = await api.get(`/analytics/hourly/${deviceId}`, {
      params: { hours },
    });
    return response.data;
  },

  getDaily: async (days = 7, deviceId?: number) => {
    const params: Record<string, unknown> = { days };
    if (deviceId) params.device_id = deviceId;
    const response = await api.get("/analytics/daily", { params });
    return response.data;
  },

  getDeviceComparison: async () => {
    const response = await api.get("/analytics/device-comparison");
    return response.data;
  },

  getAlertsTrend: async (days = 7) => {
    const response = await api.get("/analytics/alerts-trend", {
      params: { days },
    });
    return response.data;
  },

  getEnergyConsumption: async (days = 30) => {
    const response = await api.get("/analytics/energy-consumption", {
      params: { days },
    });
    return response.data;
  },
};

export const reportApi = {
  getDailySummary: async (date?: string) => {
    const params: Record<string, unknown> = {};
    if (date) params.date = date;
    const response = await api.get("/reports/daily-summary", { params });
    return response.data;
  },

  getWeeklySummary: async () => {
    const response = await api.get("/reports/weekly-summary");
    return response.data;
  },

  getDeviceReport: async (deviceId: number, days = 30) => {
    const response = await api.get(`/reports/device/${deviceId}`, {
      params: { days },
    });
    return response.data;
  },
};

export const authApi = {
  login: async (username: string, password: string) => {
    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    const response = await api.post("/auth/login", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  register: async (data: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
  }) => {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
};

export default api;

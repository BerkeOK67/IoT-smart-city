from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List, Any
from enum import Enum


class DeviceType(str, Enum):
    TEMPERATURE_HUMIDITY = "temperature_humidity"
    AIR_QUALITY = "air_quality"
    TRAFFIC = "traffic"
    LIGHTING = "lighting"
    ENERGY = "energy"


class DeviceStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"
    ERROR = "error"


class AlertSeverity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertType(str, Enum):
    HIGH_TEMPERATURE = "high_temperature"
    LOW_HUMIDITY = "low_humidity"
    POOR_AIR_QUALITY = "poor_air_quality"
    HIGH_TRAFFIC = "high_traffic"
    DEVICE_OFFLINE = "device_offline"
    HIGH_ENERGY = "high_energy"
    SENSOR_ERROR = "sensor_error"


class UserRole(str, Enum):
    ADMIN = "admin"
    OPERATOR = "operator"
    VIEWER = "viewer"


class DeviceBase(BaseModel):
    device_id: str
    name: str
    device_type: DeviceType
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = None


class DeviceCreate(DeviceBase):
    pass


class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[DeviceStatus] = None
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class DeviceResponse(DeviceBase):
    id: int
    status: DeviceStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime
    last_seen: Optional[datetime] = None

    class Config:
        from_attributes = True


class SensorDataBase(BaseModel):
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    air_quality: Optional[float] = None
    traffic_count: Optional[int] = None
    light_level: Optional[float] = None
    energy_consumption: Optional[float] = None
    raw_data: Optional[dict] = None


class SensorDataCreate(SensorDataBase):
    device_id: str
    timestamp: Optional[datetime] = None


class SensorDataResponse(SensorDataBase):
    id: int
    device_id: int
    timestamp: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class SensorDataWithDevice(SensorDataResponse):
    device: DeviceResponse


class AlertBase(BaseModel):
    alert_type: AlertType
    severity: AlertSeverity
    message: str
    threshold_value: Optional[float] = None
    actual_value: Optional[float] = None


class AlertCreate(AlertBase):
    device_id: int


class AlertResponse(AlertBase):
    id: int
    device_id: int
    is_resolved: bool
    resolved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AlertWithDevice(AlertResponse):
    device: DeviceResponse


class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole = UserRole.VIEWER


class UserCreate(UserBase):
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


class DashboardStats(BaseModel):
    total_devices: int
    active_devices: int
    total_alerts: int
    unresolved_alerts: int
    avg_temperature: Optional[float] = None
    avg_humidity: Optional[float] = None
    avg_air_quality: Optional[float] = None


class AnalyticsData(BaseModel):
    period: str
    data: List[dict]
    summary: dict


class ReportRequest(BaseModel):
    report_type: str
    start_date: datetime
    end_date: datetime
    device_ids: Optional[List[int]] = None
    format: str = "pdf"


class ReportResponse(BaseModel):
    id: int
    report_type: str
    file_path: str
    created_at: datetime

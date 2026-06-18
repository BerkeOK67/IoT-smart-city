from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from .database import Base


class DeviceType(str, enum.Enum):
    TEMPERATURE_HUMIDITY = "temperature_humidity"
    AIR_QUALITY = "air_quality"
    TRAFFIC = "traffic"
    LIGHTING = "lighting"
    ENERGY = "energy"


class DeviceStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"
    ERROR = "error"


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    device_type = Column(Enum(DeviceType), nullable=False)
    status = Column(Enum(DeviceStatus), default=DeviceStatus.ACTIVE)
    location_name = Column(String(200))
    latitude = Column(Float)
    longitude = Column(Float)
    description = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_seen = Column(DateTime)
    is_active = Column(Boolean, default=True)

    sensor_data = relationship("SensorData", back_populates="device")
    alerts = relationship("Alert", back_populates="device")

    def __repr__(self):
        return f"<Device {self.device_id}: {self.name}>"

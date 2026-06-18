from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Boolean, Float
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from .database import Base


class AlertSeverity(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertType(str, enum.Enum):
    HIGH_TEMPERATURE = "high_temperature"
    LOW_HUMIDITY = "low_humidity"
    POOR_AIR_QUALITY = "poor_air_quality"
    HIGH_TRAFFIC = "high_traffic"
    DEVICE_OFFLINE = "device_offline"
    HIGH_ENERGY = "high_energy"
    SENSOR_ERROR = "sensor_error"


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    alert_type = Column(Enum(AlertType), nullable=False)
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.MEDIUM)
    message = Column(String(500), nullable=False)
    threshold_value = Column(Float)
    actual_value = Column(Float)
    is_resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    device = relationship("Device", back_populates="alerts")

    def __repr__(self):
        return f"<Alert {self.id}: {self.alert_type} - {self.severity}>"

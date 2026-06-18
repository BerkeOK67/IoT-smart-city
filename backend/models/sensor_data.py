from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class SensorData(Base):
    __tablename__ = "sensor_data"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    
    temperature = Column(Float)
    humidity = Column(Float)
    air_quality = Column(Float)
    traffic_count = Column(Integer)
    light_level = Column(Float)
    energy_consumption = Column(Float)
    
    raw_data = Column(JSON)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    device = relationship("Device", back_populates="sensor_data")

    def __repr__(self):
        return f"<SensorData {self.id} from Device {self.device_id}>"

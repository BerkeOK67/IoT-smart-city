from datetime import datetime
from sqlalchemy.orm import Session

from models import Alert, Device, SensorData
from models.alert import AlertType, AlertSeverity


class AlertThresholds:
    HIGH_TEMPERATURE = 40.0
    LOW_HUMIDITY = 20.0
    POOR_AIR_QUALITY = 300.0
    HIGH_TRAFFIC = 1000
    HIGH_ENERGY = 500.0


class AlertService:
    def __init__(self):
        self.thresholds = AlertThresholds()

    def check_thresholds(self, db: Session, device: Device, sensor_data: SensorData):
        alerts_created = []
        
        if sensor_data.temperature and sensor_data.temperature > self.thresholds.HIGH_TEMPERATURE:
            alert = self._create_alert(
                db=db,
                device_id=device.id,
                alert_type=AlertType.HIGH_TEMPERATURE,
                severity=AlertSeverity.HIGH if sensor_data.temperature > 45 else AlertSeverity.MEDIUM,
                message=f"Yüksek sıcaklık tespit edildi: {sensor_data.temperature}°C",
                threshold=self.thresholds.HIGH_TEMPERATURE,
                actual=sensor_data.temperature
            )
            if alert:
                alerts_created.append(alert)
        
        if sensor_data.humidity and sensor_data.humidity < self.thresholds.LOW_HUMIDITY:
            alert = self._create_alert(
                db=db,
                device_id=device.id,
                alert_type=AlertType.LOW_HUMIDITY,
                severity=AlertSeverity.MEDIUM,
                message=f"Düşük nem tespit edildi: %{sensor_data.humidity}",
                threshold=self.thresholds.LOW_HUMIDITY,
                actual=sensor_data.humidity
            )
            if alert:
                alerts_created.append(alert)
        
        if sensor_data.air_quality and sensor_data.air_quality > self.thresholds.POOR_AIR_QUALITY:
            severity = AlertSeverity.CRITICAL if sensor_data.air_quality > 400 else AlertSeverity.HIGH
            alert = self._create_alert(
                db=db,
                device_id=device.id,
                alert_type=AlertType.POOR_AIR_QUALITY,
                severity=severity,
                message=f"Kötü hava kalitesi tespit edildi: AQI {sensor_data.air_quality}",
                threshold=self.thresholds.POOR_AIR_QUALITY,
                actual=sensor_data.air_quality
            )
            if alert:
                alerts_created.append(alert)
        
        if sensor_data.traffic_count and sensor_data.traffic_count > self.thresholds.HIGH_TRAFFIC:
            alert = self._create_alert(
                db=db,
                device_id=device.id,
                alert_type=AlertType.HIGH_TRAFFIC,
                severity=AlertSeverity.MEDIUM,
                message=f"Yüksek trafik yoğunluğu: {sensor_data.traffic_count} araç",
                threshold=self.thresholds.HIGH_TRAFFIC,
                actual=sensor_data.traffic_count
            )
            if alert:
                alerts_created.append(alert)
        
        if sensor_data.energy_consumption and sensor_data.energy_consumption > self.thresholds.HIGH_ENERGY:
            alert = self._create_alert(
                db=db,
                device_id=device.id,
                alert_type=AlertType.HIGH_ENERGY,
                severity=AlertSeverity.LOW,
                message=f"Yüksek enerji tüketimi: {sensor_data.energy_consumption} kWh",
                threshold=self.thresholds.HIGH_ENERGY,
                actual=sensor_data.energy_consumption
            )
            if alert:
                alerts_created.append(alert)
        
        return alerts_created

    def _create_alert(
        self,
        db: Session,
        device_id: int,
        alert_type: AlertType,
        severity: AlertSeverity,
        message: str,
        threshold: float,
        actual: float
    ):
        existing = db.query(Alert).filter(
            Alert.device_id == device_id,
            Alert.alert_type == alert_type,
            Alert.is_resolved == False
        ).first()
        
        if existing:
            return None
        
        alert = Alert(
            device_id=device_id,
            alert_type=alert_type,
            severity=severity,
            message=message,
            threshold_value=threshold,
            actual_value=actual
        )
        
        db.add(alert)
        db.commit()
        db.refresh(alert)
        
        print(f"Alarm oluşturuldu: {alert_type.value} - {message}")
        return alert

    def resolve_alert(self, db: Session, alert_id: int):
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if alert:
            alert.is_resolved = True
            alert.resolved_at = datetime.utcnow()
            db.commit()
            return alert
        return None

    def get_active_alerts(self, db: Session, device_id: int = None):
        query = db.query(Alert).filter(Alert.is_resolved == False)
        if device_id:
            query = query.filter(Alert.device_id == device_id)
        return query.all()

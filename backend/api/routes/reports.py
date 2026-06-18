from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Optional, List
import os

from api.schemas import ReportRequest
from models import get_db, Device, SensorData, Alert

router = APIRouter(prefix="/reports", tags=["Raporlama"])

REPORTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "reports")


def ensure_reports_dir():
    if not os.path.exists(REPORTS_DIR):
        os.makedirs(REPORTS_DIR)


@router.post("/generate")
def generate_report(
    report: ReportRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    ensure_reports_dir()
    
    report_id = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"report_{report.report_type}_{report_id}.{report.format}"
    filepath = os.path.join(REPORTS_DIR, filename)
    
    return {
        "message": "Rapor oluşturuluyor",
        "report_id": report_id,
        "filename": filename,
        "status": "processing"
    }


@router.get("/daily-summary")
def get_daily_summary(
    date: Optional[str] = None,
    db: Session = Depends(get_db)
):
    if date:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
    else:
        target_date = datetime.utcnow().date()
    
    start = datetime.combine(target_date, datetime.min.time())
    end = start + timedelta(days=1)
    
    sensor_stats = db.query(
        func.count(SensorData.id).label('total_readings'),
        func.avg(SensorData.temperature).label('avg_temp'),
        func.min(SensorData.temperature).label('min_temp'),
        func.max(SensorData.temperature).label('max_temp'),
        func.avg(SensorData.humidity).label('avg_humidity'),
        func.avg(SensorData.air_quality).label('avg_air_quality'),
        func.sum(SensorData.energy_consumption).label('total_energy')
    ).filter(
        SensorData.timestamp >= start,
        SensorData.timestamp < end
    ).first()
    
    alert_stats = db.query(
        func.count(Alert.id).label('total_alerts')
    ).filter(
        Alert.created_at >= start,
        Alert.created_at < end
    ).first()
    
    active_devices = db.query(Device).filter(
        Device.last_seen >= start
    ).count()
    
    return {
        "date": str(target_date),
        "total_readings": sensor_stats.total_readings or 0,
        "active_devices": active_devices,
        "temperature": {
            "average": round(sensor_stats.avg_temp, 2) if sensor_stats.avg_temp else None,
            "min": round(sensor_stats.min_temp, 2) if sensor_stats.min_temp else None,
            "max": round(sensor_stats.max_temp, 2) if sensor_stats.max_temp else None
        },
        "humidity_average": round(sensor_stats.avg_humidity, 2) if sensor_stats.avg_humidity else None,
        "air_quality_average": round(sensor_stats.avg_air_quality, 2) if sensor_stats.avg_air_quality else None,
        "total_energy_consumption": round(sensor_stats.total_energy, 2) if sensor_stats.total_energy else 0,
        "total_alerts": alert_stats.total_alerts or 0
    }


@router.get("/weekly-summary")
def get_weekly_summary(db: Session = Depends(get_db)):
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=7)
    
    daily_data = []
    for i in range(7):
        day = start_date + timedelta(days=i)
        day_start = datetime.combine(day.date(), datetime.min.time())
        day_end = day_start + timedelta(days=1)
        
        stats = db.query(
            func.avg(SensorData.temperature).label('avg_temp'),
            func.avg(SensorData.humidity).label('avg_humidity'),
            func.avg(SensorData.air_quality).label('avg_air_quality'),
            func.sum(SensorData.energy_consumption).label('total_energy'),
            func.count(SensorData.id).label('readings')
        ).filter(
            SensorData.timestamp >= day_start,
            SensorData.timestamp < day_end
        ).first()
        
        alerts = db.query(func.count(Alert.id)).filter(
            Alert.created_at >= day_start,
            Alert.created_at < day_end
        ).scalar()
        
        daily_data.append({
            "date": str(day.date()),
            "avg_temperature": round(stats.avg_temp, 2) if stats.avg_temp else None,
            "avg_humidity": round(stats.avg_humidity, 2) if stats.avg_humidity else None,
            "avg_air_quality": round(stats.avg_air_quality, 2) if stats.avg_air_quality else None,
            "total_energy": round(stats.total_energy, 2) if stats.total_energy else 0,
            "readings": stats.readings or 0,
            "alerts": alerts or 0
        })
    
    return {
        "period": {
            "start": str(start_date.date()),
            "end": str(end_date.date())
        },
        "daily_data": daily_data,
        "summary": {
            "total_readings": sum(d["readings"] for d in daily_data),
            "total_alerts": sum(d["alerts"] for d in daily_data),
            "total_energy": sum(d["total_energy"] for d in daily_data)
        }
    }


@router.get("/device/{device_id}")
def get_device_report(
    device_id: int,
    days: int = 30,
    db: Session = Depends(get_db)
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    start_date = datetime.utcnow() - timedelta(days=days)
    
    sensor_stats = db.query(
        func.count(SensorData.id).label('total_readings'),
        func.avg(SensorData.temperature).label('avg_temp'),
        func.min(SensorData.temperature).label('min_temp'),
        func.max(SensorData.temperature).label('max_temp'),
        func.avg(SensorData.humidity).label('avg_humidity'),
        func.avg(SensorData.air_quality).label('avg_air_quality'),
        func.sum(SensorData.energy_consumption).label('total_energy')
    ).filter(
        SensorData.device_id == device_id,
        SensorData.timestamp >= start_date
    ).first()
    
    alert_count = db.query(func.count(Alert.id)).filter(
        Alert.device_id == device_id,
        Alert.created_at >= start_date
    ).scalar()
    
    return {
        "device": {
            "id": device.id,
            "device_id": device.device_id,
            "name": device.name,
            "type": device.device_type.value if device.device_type else None,
            "status": device.status.value if device.status else None,
            "location": device.location_name
        },
        "period_days": days,
        "statistics": {
            "total_readings": sensor_stats.total_readings or 0,
            "temperature": {
                "average": round(sensor_stats.avg_temp, 2) if sensor_stats.avg_temp else None,
                "min": round(sensor_stats.min_temp, 2) if sensor_stats.min_temp else None,
                "max": round(sensor_stats.max_temp, 2) if sensor_stats.max_temp else None
            },
            "humidity_average": round(sensor_stats.avg_humidity, 2) if sensor_stats.avg_humidity else None,
            "air_quality_average": round(sensor_stats.avg_air_quality, 2) if sensor_stats.avg_air_quality else None,
            "total_energy": round(sensor_stats.total_energy, 2) if sensor_stats.total_energy else 0,
            "alert_count": alert_count or 0
        }
    }

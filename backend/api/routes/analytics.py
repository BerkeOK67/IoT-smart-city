from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import Optional
from datetime import datetime, timedelta

from models import get_db, Device, SensorData, Alert

router = APIRouter(prefix="/analytics", tags=["Veri Analizi"])


@router.get("/dashboard")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_devices = db.query(Device).count()
    active_devices = db.query(Device).filter(Device.status == "active").count()
    total_alerts = db.query(Alert).count()
    unresolved_alerts = db.query(Alert).filter(Alert.is_resolved == False).count()
    
    last_24h = datetime.utcnow() - timedelta(hours=24)
    
    avg_stats = db.query(
        func.avg(SensorData.temperature),
        func.avg(SensorData.humidity),
        func.avg(SensorData.air_quality)
    ).filter(SensorData.timestamp >= last_24h).first()
    
    return {
        "total_devices": total_devices,
        "active_devices": active_devices,
        "total_alerts": total_alerts,
        "unresolved_alerts": unresolved_alerts,
        "avg_temperature": round(avg_stats[0], 2) if avg_stats[0] else None,
        "avg_humidity": round(avg_stats[1], 2) if avg_stats[1] else None,
        "avg_air_quality": round(avg_stats[2], 2) if avg_stats[2] else None
    }


@router.get("/hourly/{device_id}")
def get_hourly_analytics(device_id: int, hours: int = 24, db: Session = Depends(get_db)):
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    data = db.query(
        extract('hour', SensorData.timestamp).label('hour'),
        func.avg(SensorData.temperature).label('avg_temp'),
        func.avg(SensorData.humidity).label('avg_humidity'),
        func.avg(SensorData.air_quality).label('avg_air_quality'),
        func.sum(SensorData.traffic_count).label('total_traffic'),
        func.avg(SensorData.energy_consumption).label('avg_energy')
    ).filter(
        SensorData.device_id == device_id,
        SensorData.timestamp >= start_time
    ).group_by(
        extract('hour', SensorData.timestamp)
    ).order_by('hour').all()
    
    return [
        {
            "hour": int(d.hour),
            "avg_temperature": round(d.avg_temp, 2) if d.avg_temp else None,
            "avg_humidity": round(d.avg_humidity, 2) if d.avg_humidity else None,
            "avg_air_quality": round(d.avg_air_quality, 2) if d.avg_air_quality else None,
            "total_traffic": d.total_traffic or 0,
            "avg_energy": round(d.avg_energy, 2) if d.avg_energy else None
        }
        for d in data
    ]


@router.get("/daily")
def get_daily_analytics(days: int = 7, device_id: Optional[int] = None, db: Session = Depends(get_db)):
    start_time = datetime.utcnow() - timedelta(days=days)
    
    query = db.query(
        func.date(SensorData.timestamp).label('date'),
        func.avg(SensorData.temperature).label('avg_temp'),
        func.avg(SensorData.humidity).label('avg_humidity'),
        func.avg(SensorData.air_quality).label('avg_air_quality'),
        func.sum(SensorData.traffic_count).label('total_traffic'),
        func.sum(SensorData.energy_consumption).label('total_energy'),
        func.count(SensorData.id).label('data_points')
    ).filter(SensorData.timestamp >= start_time)
    
    if device_id:
        query = query.filter(SensorData.device_id == device_id)
    
    data = query.group_by(
        func.date(SensorData.timestamp)
    ).order_by('date').all()
    
    return [
        {
            "date": str(d.date),
            "avg_temperature": round(d.avg_temp, 2) if d.avg_temp else None,
            "avg_humidity": round(d.avg_humidity, 2) if d.avg_humidity else None,
            "avg_air_quality": round(d.avg_air_quality, 2) if d.avg_air_quality else None,
            "total_traffic": d.total_traffic or 0,
            "total_energy": round(d.total_energy, 2) if d.total_energy else None,
            "data_points": d.data_points
        }
        for d in data
    ]


@router.get("/device-comparison")
def get_device_comparison(db: Session = Depends(get_db)):
    last_24h = datetime.utcnow() - timedelta(hours=24)
    
    data = db.query(
        Device.id,
        Device.name,
        Device.device_type,
        func.avg(SensorData.temperature).label('avg_temp'),
        func.avg(SensorData.humidity).label('avg_humidity'),
        func.avg(SensorData.air_quality).label('avg_air_quality'),
        func.count(SensorData.id).label('data_points')
    ).join(SensorData, Device.id == SensorData.device_id).filter(
        SensorData.timestamp >= last_24h
    ).group_by(Device.id, Device.name, Device.device_type).all()
    
    return [
        {
            "device_id": d.id,
            "name": d.name,
            "device_type": d.device_type,
            "avg_temperature": round(d.avg_temp, 2) if d.avg_temp else None,
            "avg_humidity": round(d.avg_humidity, 2) if d.avg_humidity else None,
            "avg_air_quality": round(d.avg_air_quality, 2) if d.avg_air_quality else None,
            "data_points": d.data_points
        }
        for d in data
    ]


@router.get("/alerts-trend")
def get_alerts_trend(days: int = 7, db: Session = Depends(get_db)):
    start_time = datetime.utcnow() - timedelta(days=days)
    
    data = db.query(
        func.date(Alert.created_at).label('date'),
        Alert.severity,
        func.count(Alert.id).label('count')
    ).filter(Alert.created_at >= start_time).group_by(
        func.date(Alert.created_at),
        Alert.severity
    ).order_by('date').all()
    
    result = {}
    for d in data:
        date_str = str(d.date)
        if date_str not in result:
            result[date_str] = {"date": date_str, "low": 0, "medium": 0, "high": 0, "critical": 0}
        result[date_str][d.severity] = d.count
    
    return list(result.values())


@router.get("/energy-consumption")
def get_energy_consumption(days: int = 30, db: Session = Depends(get_db)):
    start_time = datetime.utcnow() - timedelta(days=days)
    
    data = db.query(
        func.date(SensorData.timestamp).label('date'),
        func.sum(SensorData.energy_consumption).label('total_energy')
    ).filter(
        SensorData.timestamp >= start_time,
        SensorData.energy_consumption.isnot(None)
    ).group_by(
        func.date(SensorData.timestamp)
    ).order_by('date').all()
    
    total = sum(d.total_energy or 0 for d in data)
    
    return {
        "period_days": days,
        "total_consumption": round(total, 2),
        "daily_average": round(total / max(len(data), 1), 2),
        "daily_data": [
            {"date": str(d.date), "consumption": round(d.total_energy, 2) if d.total_energy else 0}
            for d in data
        ]
    }

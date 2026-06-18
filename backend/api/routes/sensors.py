from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta

from api.schemas import SensorDataCreate, SensorDataResponse, SensorDataWithDevice
from models import get_db, Device, SensorData

router = APIRouter(prefix="/sensors", tags=["Sensör Verileri"])


@router.get("/latest", response_model=List[SensorDataResponse])
def get_latest_sensor_data(
    limit: int = 100,
    hours: int = 2,
    device_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Son verileri getirir (varsayılan: son 2 saat, max 100 kayıt)"""
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    query = db.query(SensorData).filter(SensorData.timestamp >= start_time)
    
    if device_id:
        query = query.filter(SensorData.device_id == device_id)
    
    data = query.order_by(desc(SensorData.timestamp)).limit(limit).all()
    return data


@router.get("/device/{device_id}", response_model=List[SensorDataResponse])
def get_device_sensor_data(
    device_id: int,
    hours: int = 24,
    db: Session = Depends(get_db)
):
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    data = db.query(SensorData).filter(
        SensorData.device_id == device_id,
        SensorData.timestamp >= start_time
    ).order_by(desc(SensorData.timestamp)).all()
    
    return data


@router.post("/", response_model=SensorDataResponse, status_code=status.HTTP_201_CREATED)
def create_sensor_data(data: SensorDataCreate, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.device_id == data.device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    sensor_data = SensorData(
        device_id=device.id,
        temperature=data.temperature,
        humidity=data.humidity,
        air_quality=data.air_quality,
        traffic_count=data.traffic_count,
        light_level=data.light_level,
        energy_consumption=data.energy_consumption,
        raw_data=data.raw_data,
        timestamp=data.timestamp or datetime.utcnow()
    )
    
    device.last_seen = datetime.utcnow()
    
    db.add(sensor_data)
    db.commit()
    db.refresh(sensor_data)
    return sensor_data


@router.post("/batch", response_model=List[SensorDataResponse])
def create_batch_sensor_data(data_list: List[SensorDataCreate], db: Session = Depends(get_db)):
    results = []
    for data in data_list:
        device = db.query(Device).filter(Device.device_id == data.device_id).first()
        if device:
            sensor_data = SensorData(
                device_id=device.id,
                temperature=data.temperature,
                humidity=data.humidity,
                air_quality=data.air_quality,
                traffic_count=data.traffic_count,
                light_level=data.light_level,
                energy_consumption=data.energy_consumption,
                raw_data=data.raw_data,
                timestamp=data.timestamp or datetime.utcnow()
            )
            device.last_seen = datetime.utcnow()
            db.add(sensor_data)
            results.append(sensor_data)
    
    db.commit()
    for r in results:
        db.refresh(r)
    return results


@router.get("/averages")
def get_sensor_averages(
    hours: int = 24,
    device_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    query = db.query(
        func.avg(SensorData.temperature).label("avg_temperature"),
        func.avg(SensorData.humidity).label("avg_humidity"),
        func.avg(SensorData.air_quality).label("avg_air_quality"),
        func.avg(SensorData.energy_consumption).label("avg_energy"),
        func.sum(SensorData.traffic_count).label("total_traffic"),
        func.count(SensorData.id).label("data_points")
    ).filter(SensorData.timestamp >= start_time)
    
    if device_id:
        query = query.filter(SensorData.device_id == device_id)
    
    result = query.first()
    
    return {
        "period_hours": hours,
        "avg_temperature": round(result.avg_temperature, 2) if result.avg_temperature else None,
        "avg_humidity": round(result.avg_humidity, 2) if result.avg_humidity else None,
        "avg_air_quality": round(result.avg_air_quality, 2) if result.avg_air_quality else None,
        "avg_energy_consumption": round(result.avg_energy, 2) if result.avg_energy else None,
        "total_traffic_count": result.total_traffic or 0,
        "data_points": result.data_points
    }


@router.get("/history")
def get_sensor_history(
    device_id: int,
    metric: str,
    days: int = 7,
    db: Session = Depends(get_db)
):
    start_time = datetime.utcnow() - timedelta(days=days)
    
    valid_metrics = ["temperature", "humidity", "air_quality", "traffic_count", "light_level", "energy_consumption"]
    if metric not in valid_metrics:
        raise HTTPException(status_code=400, detail=f"Geçersiz metrik. Geçerli metrikler: {valid_metrics}")
    
    data = db.query(SensorData).filter(
        SensorData.device_id == device_id,
        SensorData.timestamp >= start_time
    ).order_by(SensorData.timestamp).all()
    
    return [
        {
            "timestamp": d.timestamp.isoformat(),
            "value": getattr(d, metric)
        }
        for d in data if getattr(d, metric) is not None
    ]

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from api.schemas import DeviceCreate, DeviceUpdate, DeviceResponse, DeviceStatus
from models import get_db, Device

router = APIRouter(prefix="/devices", tags=["Cihazlar"])


@router.get("/", response_model=List[DeviceResponse])
def get_devices(
    skip: int = 0,
    limit: int = 100,
    status: Optional[DeviceStatus] = None,
    device_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Device)
    
    if status:
        query = query.filter(Device.status == status)
    if device_type:
        query = query.filter(Device.device_type == device_type)
    
    devices = query.offset(skip).limit(limit).all()
    return devices


@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(device_id: int, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    return device


@router.get("/by-device-id/{device_id}", response_model=DeviceResponse)
def get_device_by_device_id(device_id: str, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    return device


@router.post("/", response_model=DeviceResponse, status_code=status.HTTP_201_CREATED)
def create_device(device: DeviceCreate, db: Session = Depends(get_db)):
    existing = db.query(Device).filter(Device.device_id == device.device_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Bu cihaz ID'si zaten kayıtlı")
    
    db_device = Device(**device.model_dump())
    db.add(db_device)
    db.commit()
    db.refresh(db_device)
    return db_device


@router.put("/{device_id}", response_model=DeviceResponse)
def update_device(device_id: int, device: DeviceUpdate, db: Session = Depends(get_db)):
    db_device = db.query(Device).filter(Device.id == device_id).first()
    if not db_device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    update_data = device.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_device, key, value)
    
    db_device.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_device)
    return db_device


@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_device(device_id: int, db: Session = Depends(get_db)):
    db_device = db.query(Device).filter(Device.id == device_id).first()
    if not db_device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    db.delete(db_device)
    db.commit()
    return None


@router.patch("/{device_id}/status", response_model=DeviceResponse)
def update_device_status(device_id: int, status: DeviceStatus, db: Session = Depends(get_db)):
    db_device = db.query(Device).filter(Device.id == device_id).first()
    if not db_device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    db_device.status = status
    db_device.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(db_device)
    return db_device


@router.get("/stats/summary")
def get_device_stats(db: Session = Depends(get_db)):
    total = db.query(Device).count()
    active = db.query(Device).filter(Device.status == "active").count()
    inactive = db.query(Device).filter(Device.status == "inactive").count()
    maintenance = db.query(Device).filter(Device.status == "maintenance").count()
    error = db.query(Device).filter(Device.status == "error").count()
    
    return {
        "total_devices": total,
        "active": active,
        "inactive": inactive,
        "maintenance": maintenance,
        "error": error
    }

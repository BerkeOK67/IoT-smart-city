from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime

from api.schemas import AlertCreate, AlertResponse, AlertSeverity, AlertType
from models import get_db, Alert, Device

router = APIRouter(prefix="/alerts", tags=["Alarmlar"])


@router.get("/", response_model=List[AlertResponse])
def get_alerts(
    skip: int = 0,
    limit: int = 100,
    severity: Optional[AlertSeverity] = None,
    alert_type: Optional[AlertType] = None,
    is_resolved: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Alert)
    
    if severity:
        query = query.filter(Alert.severity == severity)
    if alert_type:
        query = query.filter(Alert.alert_type == alert_type)
    if is_resolved is not None:
        query = query.filter(Alert.is_resolved == is_resolved)
    
    alerts = query.order_by(desc(Alert.created_at)).offset(skip).limit(limit).all()
    return alerts


@router.get("/unresolved", response_model=List[AlertResponse])
def get_unresolved_alerts(db: Session = Depends(get_db)):
    alerts = db.query(Alert).filter(
        Alert.is_resolved == False
    ).order_by(desc(Alert.created_at)).all()
    return alerts


@router.get("/device/{device_id}", response_model=List[AlertResponse])
def get_device_alerts(device_id: int, db: Session = Depends(get_db)):
    alerts = db.query(Alert).filter(
        Alert.device_id == device_id
    ).order_by(desc(Alert.created_at)).all()
    return alerts


@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alarm bulunamadı")
    return alert


@router.post("/", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(alert: AlertCreate, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == alert.device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Cihaz bulunamadı")
    
    db_alert = Alert(**alert.model_dump())
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert


@router.patch("/{alert_id}/resolve", response_model=AlertResponse)
def resolve_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alarm bulunamadı")
    
    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(alert)
    return alert


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alarm bulunamadı")
    
    db.delete(alert)
    db.commit()
    return None


@router.get("/stats/summary")
def get_alert_stats(db: Session = Depends(get_db)):
    total = db.query(Alert).count()
    unresolved = db.query(Alert).filter(Alert.is_resolved == False).count()
    critical = db.query(Alert).filter(Alert.severity == "critical", Alert.is_resolved == False).count()
    high = db.query(Alert).filter(Alert.severity == "high", Alert.is_resolved == False).count()
    
    return {
        "total_alerts": total,
        "unresolved": unresolved,
        "critical": critical,
        "high": high,
        "resolved": total - unresolved
    }

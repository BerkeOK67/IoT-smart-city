from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from models import Base, engine
from api.routes import devices, sensors, alerts, reports, auth, analytics
from services import MQTTService

mqtt_service = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global mqtt_service
    
    Base.metadata.create_all(bind=engine)
    print("Veritabanı tabloları oluşturuldu")
    
    mqtt_enabled = os.getenv("MQTT_ENABLED", "false").lower() == "true"
    if mqtt_enabled:
        mqtt_service = MQTTService()
        mqtt_service.start()
    
    yield
    
    if mqtt_service:
        mqtt_service.stop()


app = FastAPI(
    title="Akıllı Şehir IoT API",
    description="IoT sensörlerinden veri toplama, analiz ve yönetim platformu",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(devices.router, prefix="/api")
app.include_router(sensors.router, prefix="/api")
app.include_router(alerts.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(reports.router, prefix="/api")


@app.get("/")
def root():
    return {
        "message": "Akıllı Şehir IoT API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "active"
    }


@app.get("/health")
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "mqtt_enabled": os.getenv("MQTT_ENABLED", "false").lower() == "true"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

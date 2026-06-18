"use client";

import { useEffect, useRef } from "react";
import type { Device } from "@/types";

interface MapComponentProps {
  devices: Device[];
  selectedDevice: Device | null;
  onDeviceSelect: (device: Device) => void;
}

export default function MapComponent({ devices, selectedDevice, onDeviceSelect }: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !mapRef.current) return;

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      
      await import("leaflet/dist/leaflet.css");

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const map = L.map(mapRef.current!, {
        center: [41.0082, 28.9784],
        zoom: 11,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      mapInstanceRef.current = map;

      const defaultIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 24px;
          height: 24px;
          background: #3b82f6;
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const selectedIcon = L.divIcon({
        className: "custom-marker-selected",
        html: `<div style="
          width: 32px;
          height: 32px;
          background: #ef4444;
          border: 4px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 12px rgba(0,0,0,0.4);
          animation: pulse 1.5s infinite;
        "></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      const devicesWithLocation = devices.filter((d) => d.latitude && d.longitude);

      devicesWithLocation.forEach((device) => {
        const isSelected = selectedDevice?.id === device.id;
        const marker = L.marker([device.latitude!, device.longitude!], {
          icon: isSelected ? selectedIcon : defaultIcon,
        }).addTo(map);

        const statusColor = device.status === "active" ? "#10b981" : 
                           device.status === "error" ? "#ef4444" : "#6b7280";

        marker.bindPopup(`
          <div style="min-width: 200px; padding: 8px;">
            <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 8px;">${device.name}</h3>
            <p style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">ID: ${device.device_id}</p>
            <p style="font-size: 12px; color: #6b7280; margin-bottom: 8px;">${device.location_name || "Konum belirtilmemiş"}</p>
            <span style="
              display: inline-block;
              padding: 2px 8px;
              border-radius: 9999px;
              font-size: 11px;
              font-weight: 500;
              background: ${statusColor}20;
              color: ${statusColor};
            ">${device.status === "active" ? "Aktif" : device.status === "error" ? "Hata" : "Pasif"}</span>
          </div>
        `);

        marker.on("click", () => {
          onDeviceSelect(device);
        });

        markersRef.current.push(marker);
      });

      if (devicesWithLocation.length > 0) {
        const bounds = L.latLngBounds(
          devicesWithLocation.map((d) => [d.latitude!, d.longitude!])
        );
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [devices]);

  useEffect(() => {
    if (!mapInstanceRef.current || !selectedDevice?.latitude || !selectedDevice?.longitude) return;

    mapInstanceRef.current.setView(
      [selectedDevice.latitude, selectedDevice.longitude],
      14,
      { animate: true }
    );
  }, [selectedDevice]);

  return (
    <>
      <style jsx global>{`
        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.8;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .leaflet-container {
          font-family: inherit;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        }
        .leaflet-popup-content {
          margin: 8px;
        }
      `}</style>
      <div ref={mapRef} className="w-full h-full rounded-xl" />
    </>
  );
}

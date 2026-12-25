"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, LocateFixed, Minus, Plus } from "lucide-react";
import type * as LType from "leaflet";
import { LatLng, LocationPoint, NearbyCaptain } from "@/types";

interface RideMapProps {
  pickup: LocationPoint | null;
  drop: LocationPoint | null;
  routePoints: LatLng[];
  nearbyCaptains: NearbyCaptain[];
  driverLocation?: LatLng | null;
  pickMode: "pickup" | "drop" | null;
  onMapPick: (mode: "pickup" | "drop", lat: number, lng: number) => void;
  onLocateMe: () => void;
  onDragLocation?: (mode: "pickup" | "drop", lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [12.9716, 77.6186]; // Bengaluru

export function RideMap({
  pickup,
  drop,
  routePoints,
  nearbyCaptains,
  driverLocation,
  pickMode,
  onMapPick,
  onLocateMe,
  onDragLocation,
}: RideMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const pickupMarkerRef = useRef<LType.Marker | null>(null);
  const dropMarkerRef = useRef<LType.Marker | null>(null);
  const driverMarkerRef = useRef<LType.Marker | null>(null);
  const routeLineRef = useRef<LType.Polyline | null>(null);
  const routeGlowRef = useRef<LType.Polyline | null>(null);
  const captainsLayerRef = useRef<LType.LayerGroup | null>(null);
  const pickModeRef = useRef<"pickup" | "drop" | null>(pickMode);
  const onMapPickRef = useRef(onMapPick);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);

  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);

  // Initialize Leaflet map once
  useEffect(() => {
    let cancelled = false;
    if (!containerRef.current || mapRef.current) return;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: 13,
        zoomControl: false,
      });

      const tileUrl =
        process.env.NEXT_PUBLIC_MAP_TILES_URL ||
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

      L.tileLayer(tileUrl, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
        className: "yara-osm-tiles",
      }).addTo(map);

      captainsLayerRef.current = L.layerGroup().addTo(map);

      map.on("click", (e: LType.LeafletMouseEvent) => {
        if (pickModeRef.current) {
          onMapPickRef.current(pickModeRef.current, e.latlng.lat, e.latlng.lng);
        }
      });

      mapRef.current = map;
      setMapReady(true);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update cursor when selecting on map
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.cursor = pickMode ? "crosshair" : "";
  }, [pickMode]);

  // Update pickup marker
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    if (!pickup) {
      pickupMarkerRef.current?.remove();
      pickupMarkerRef.current = null;
      return;
    }

    const icon = L.divIcon({
      className: "yara-pin-wrapper",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: `
        <div style="width:28px;height:28px;border-radius:9999px;background:#1E3A8A;border:3px solid #FFF7E6;box-shadow:0 6px 18px rgba(30,58,138,0.38);display:flex;align-items:center;justify-content:center;">
          <div style="width:8px;height:8px;border-radius:9999px;background:#F2C14E;"></div>
        </div>
      `,
    });

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.setLatLng([pickup.lat, pickup.lng]);
    } else {
      const marker = L.marker([pickup.lat, pickup.lng], {
        icon,
        draggable: Boolean(onDragLocation),
      }).addTo(map);
      marker.bindTooltip("Pickup", { direction: "top", offset: [0, -14] });
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onDragLocation?.("pickup", pos.lat, pos.lng);
      });
      pickupMarkerRef.current = marker;
    }
  }, [pickup, mapReady, onDragLocation]);

  // Update drop marker
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    if (!drop) {
      dropMarkerRef.current?.remove();
      dropMarkerRef.current = null;
      return;
    }

    const icon = L.divIcon({
      className: "yara-pin-wrapper",
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      html: `
        <div style="width:28px;height:28px;border-radius:8px;background:#F2C14E;border:3px solid #1E3A8A;box-shadow:0 6px 18px rgba(30,58,138,0.32);display:flex;align-items:center;justify-content:center;">
          <div style="width:8px;height:8px;border-radius:2px;background:#1E3A8A;"></div>
        </div>
      `,
    });

    if (dropMarkerRef.current) {
      dropMarkerRef.current.setLatLng([drop.lat, drop.lng]);
    } else {
      const marker = L.marker([drop.lat, drop.lng], {
        icon,
        draggable: Boolean(onDragLocation),
      }).addTo(map);
      marker.bindTooltip("Drop-off", { direction: "top", offset: [0, -14] });
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onDragLocation?.("drop", pos.lat, pos.lng);
      });
      dropMarkerRef.current = marker;
    }
  }, [drop, mapReady, onDragLocation]);

  // Draw route polyline & fit bounds
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    routeLineRef.current?.remove();
    routeGlowRef.current?.remove();
    routeLineRef.current = null;
    routeGlowRef.current = null;

    if (routePoints.length > 1) {
      const coords: [number, number][] = routePoints.map((p) => [p.lat, p.lng]);
      routeGlowRef.current = L.polyline(coords, {
        color: "#F2C14E",
        weight: 9,
        opacity: 0.45,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      routeLineRef.current = L.polyline(coords, {
        color: "#1E3A8A",
        weight: 4.5,
        opacity: 0.96,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      const bounds = L.latLngBounds(coords);
      map.fitBounds(bounds, { padding: [70, 70], maxZoom: 15 });
    } else if (pickup && !drop) {
      map.flyTo([pickup.lat, pickup.lng], 14, { duration: 0.7 });
    } else if (!pickup && drop) {
      map.flyTo([drop.lat, drop.lng], 14, { duration: 0.7 });
    }
  }, [routePoints, pickup, drop, mapReady]);

  // Nearby captains
  useEffect(() => {
    const L = leafletRef.current;
    const layer = captainsLayerRef.current;
    if (!mapReady || !L || !layer) return;

    layer.clearLayers();
    if (driverLocation) return; // hide ambient cars during active tracking

    nearbyCaptains.forEach((cap) => {
      const color = cap.vehicleType === "bike" ? "#F2C14E" : cap.vehicleType === "auto" ? "#2EC4B6" : "#1E3A8A";
      const icon = L.divIcon({
        className: "yara-pin-wrapper",
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        html: `
          <div style="width:22px;height:22px;border-radius:9999px;background:#ffffff;border:2px solid ${color};box-shadow:0 3px 10px rgba(15,23,42,0.18);display:flex;align-items:center;justify-content:center;">
            <div style="width:8px;height:8px;border-radius:9999px;background:${color};"></div>
          </div>
        `,
      });
      L.marker([cap.lat, cap.lng], { icon })
        .bindTooltip(`Yara ${cap.vehicleType.toUpperCase()} · ★ ${cap.rating}`, { direction: "top" })
        .addTo(layer);
    });
  }, [nearbyCaptains, driverLocation, mapReady]);

  // Live active driver marker
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;

    if (!driverLocation) {
      driverMarkerRef.current?.remove();
      driverMarkerRef.current = null;
      return;
    }

    const icon = L.divIcon({
      className: "yara-pin-wrapper",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      html: `
        <div class="yara-beacon" style="width:34px;height:34px;border-radius:9999px;background:#1E3A8A;border:3px solid #2EC4B6;display:flex;align-items:center;justify-content:center;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F2C14E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(45deg)">
            <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
          </svg>
        </div>
      `,
    });

    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng]);
    } else {
      driverMarkerRef.current = L.marker([driverLocation.lat, driverLocation.lng], { icon })
        .bindTooltip("Your Yara Captain", { direction: "top", offset: [0, -18] })
        .addTo(map);
    }
  }, [driverLocation, mapReady]);

  const handleRecenter = () => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    if (routePoints.length > 1) {
      map.fitBounds(L.latLngBounds(routePoints.map((p) => [p.lat, p.lng])), {
        padding: [70, 70],
        maxZoom: 15,
      });
    } else if (pickup) {
      map.flyTo([pickup.lat, pickup.lng], 14, { duration: 0.6 });
    } else {
      map.flyTo(DEFAULT_CENTER, 13, { duration: 0.6 });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Map picking banner */}
      {pickMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[450] flex items-center gap-2 rounded-full bg-slate-900 text-white px-4 py-2 text-xs font-semibold shadow-float border border-amber-400/60">
          <Crosshair size={14} className="text-amber-400 animate-pulse" />
          Tap anywhere on the map to set{" "}
          <span className="text-amber-400 uppercase">{pickMode}</span> location
        </div>
      )}

      {/* Subtle legend pill */}
      <div className="hidden sm:flex absolute top-4 right-4 z-[420] items-center gap-3 rounded-full bg-[#FFFBF2]/95 backdrop-blur-md px-3.5 py-2 shadow-card border border-[#F1E6CE] text-xs font-semibold text-[#1E3A8A]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A] ring-2 ring-[#F2C14E]" />
          Pickup
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F2C14E] ring-2 ring-[#1E3A8A]" />
          Drop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2EC4B6]" />
          {nearbyCaptains.length} nearby
        </span>
      </div>

      {/* Floating Map Controls */}
      <div className="absolute bottom-9 lg:bottom-6 right-3 lg:right-4 z-[420] flex flex-col gap-1.5 lg:gap-2">
        <button
          onClick={() => mapRef.current?.zoomIn()}
          className="h-10 w-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-card flex items-center justify-center text-slate-800 transition"
          aria-label="Zoom in"
        >
          <Plus size={18} />
        </button>
        <button
          onClick={() => mapRef.current?.zoomOut()}
          className="h-10 w-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-card flex items-center justify-center text-slate-800 transition"
          aria-label="Zoom out"
        >
          <Minus size={18} />
        </button>
        <button
          onClick={handleRecenter}
          className="h-10 w-10 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-card flex items-center justify-center text-slate-800 transition"
          title="Fit route"
          aria-label="Fit route"
        >
          <Crosshair size={18} />
        </button>
        <button
          onClick={onLocateMe}
          className="h-10 w-10 rounded-xl bg-[#1E3A8A] hover:bg-[#152C6B] text-[#F2C14E] shadow-card flex items-center justify-center transition"
          title="Use my current location"
          aria-label="Locate me"
        >
          <LocateFixed size={18} />
        </button>
      </div>
    </div>
  );
}

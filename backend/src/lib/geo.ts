import { FareEstimate, LatLng, PromoCode, VehicleConfig, VehicleType } from "../types";
import { VEHICLE_CONFIGS } from "../data/seed";

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  // Multiply by road-network factor (~1.24) for realistic urban driving distance
  return Math.max(0.8, Number((R * c * 1.24).toFixed(2)));
}

export function buildRoutePoints(start: LatLng, end: LatLng, segments = 24): LatLng[] {
  const points: LatLng[] = [];
  const dx = end.lng - start.lng;
  const dy = end.lat - start.lat;
  const dist = Math.hypot(dx, dy);

  // Subtle natural bend perpendicular to straight line to simulate city roads
  const curveScale = Math.min(0.14, Math.max(0.04, dist * 0.12));
  const nx = dist > 0 ? -dy / dist : 0;
  const ny = dist > 0 ? dx / dist : 0;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const wave = Math.sin(t * Math.PI) * curveScale * dist;
    const micro = Math.sin(t * Math.PI * 2) * wave * 0.25;
    points.push({
      lat: Number((start.lat + dy * t + (ny * (wave + micro))).toFixed(6)),
      lng: Number((start.lng + dx * t + (nx * (wave + micro))).toFixed(6)),
    });
  }
  return points;
}

export function interpolatePath(points: LatLng[], progress01: number): LatLng {
  if (points.length === 0) return { lat: 12.9716, lng: 77.5946 };
  if (progress01 <= 0) return points[0];
  if (progress01 >= 1) return points[points.length - 1];

  const scaled = progress01 * (points.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const p0 = points[idx];
  const p1 = points[Math.min(idx + 1, points.length - 1)];

  return {
    lat: Number((p0.lat + (p1.lat - p0.lat) * frac).toFixed(6)),
    lng: Number((p0.lng + (p1.lng - p0.lng) * frac).toFixed(6)),
  };
}

export function getSurgeMultiplier(): number {
  const hour = new Date().getHours();
  if ((hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 21)) {
    return 1.15;
  }
  return 1;
}

export function computePromoDiscount(
  fare: number,
  vehicleType: VehicleType,
  promo?: PromoCode
): number {
  if (!promo) return 0;
  if (promo.applicableVehicles && !promo.applicableVehicles.includes(vehicleType)) {
    return 0;
  }
  if (fare < promo.minFare) return 0;
  if (promo.discountType === "flat") {
    return Math.min(promo.value, fare - 10);
  }
  return Math.min(Math.round((fare * promo.value) / 100), promo.maxDiscount, fare - 10);
}

export function calculateEstimateForVehicle(
  config: VehicleConfig,
  distanceKm: number,
  promo?: PromoCode,
  surgeMultiplier = getSurgeMultiplier()
): FareEstimate {
  const durationMin = Math.max(4, Math.round((distanceKm / config.avgSpeedKmh) * 60));
  const rawDistanceFare = distanceKm * config.perKm;
  const rawTimeFare = durationMin * config.perMin;
  const subtotal = Math.max(config.minFare, config.baseFare + rawDistanceFare + rawTimeFare);
  const originalFare = Math.round(subtotal * surgeMultiplier);
  const discount = Math.max(0, computePromoDiscount(originalFare, config.type, promo));
  const totalFare = Math.max(15, originalFare - discount);
  const etaMin = config.etaBaseMin + (config.type === "xl" ? 1 : 0);

  return {
    type: config.type,
    name: config.name,
    tagline: config.tagline,
    capacity: config.capacity,
    distanceKm,
    durationMin,
    etaMin,
    baseFare: Math.round(config.baseFare),
    distanceFare: Math.round(rawDistanceFare),
    timeFare: Math.round(rawTimeFare),
    surgeMultiplier,
    discount,
    originalFare,
    totalFare,
  };
}

export function calculateAllEstimates(
  pickup: LatLng,
  drop: LatLng,
  promo?: PromoCode,
  configs: VehicleConfig[] = VEHICLE_CONFIGS
): { distanceKm: number; surgeMultiplier: number; estimates: FareEstimate[] } {
  const distanceKm = haversineKm(pickup, drop);
  const surgeMultiplier = getSurgeMultiplier();
  const estimates = configs.map((cfg) =>
    calculateEstimateForVehicle(cfg, distanceKm, promo, surgeMultiplier)
  );
  return { distanceKm, surgeMultiplier, estimates };
}

export function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "YR-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { getDb, saveDb } from "../store/db";
import { VEHICLE_CONFIGS } from "../data/seed";
import {
  buildRoutePoints,
  calculateAllEstimates,
  calculateEstimateForVehicle,
  generateBookingCode,
  generateOtp,
  haversineKm,
  interpolatePath,
} from "../lib/geo";
import { AuthRequest, optionalAuth, requireAuth } from "../middleware/auth";
import { Ride, RideStatus } from "../types";

const router = Router();

const pointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().min(1),
  name: z.string().optional(),
  city: z.string().optional(),
});

const estimateSchema = z.object({
  pickup: pointSchema,
  drop: pointSchema,
  promoCode: z.string().optional(),
});

const bookSchema = z.object({
  pickup: pointSchema,
  drop: pointSchema,
  vehicleType: z.enum(["bike", "auto", "mini", "sedan", "xl", "parcel"]),
  paymentMethod: z.enum(["cash", "wallet", "upi", "card"]),
  promoCode: z.string().optional(),
  scheduledAt: z.string().optional(),
});

function advanceRideSimulation(ride: Ride): boolean {
  if (ride.status === "COMPLETED" || ride.status === "CANCELLED") {
    return false;
  }

  const elapsedSec = (Date.now() - new Date(ride.createdAt).getTime()) / 1000;
  let changed = false;

  const pushEvent = (status: RideStatus, message: string) => {
    if (!ride.events.some((e) => e.status === status)) {
      ride.events.push({ status, timestamp: new Date().toISOString(), message });
    }
  };

  if (ride.status === "SEARCHING" && elapsedSec >= 3.5) {
    const db = getDb();
    const matched =
      db.captains.find((c) => c.vehicleType === ride.vehicleType && c.isOnline) ||
      db.captains.find((c) => c.isOnline) ||
      db.captains[0];
    ride.captain = matched;
    ride.status = "DRIVER_ASSIGNED";
    ride.driverLocation = { ...matched.currentLocation };
    ride.driverEtaMin = 4;
    pushEvent("DRIVER_ASSIGNED", `${matched.name} (${matched.vehicleModel}) accepted your ride`);
    changed = true;
  }

  if (ride.status === "DRIVER_ASSIGNED" && elapsedSec >= 7) {
    ride.status = "ARRIVING";
    ride.driverEtaMin = 2;
    if (ride.captain) {
      const approachPath = buildRoutePoints(ride.captain.currentLocation, ride.pickup, 10);
      ride.driverLocation = interpolatePath(approachPath, 0.55);
    }
    pushEvent("ARRIVING", `${ride.captain?.name || "Your captain"} is on the way to pickup`);
    changed = true;
  }

  if (ride.status === "ARRIVING" && elapsedSec >= 13) {
    ride.status = "ARRIVED";
    ride.driverEtaMin = 0;
    ride.driverLocation = { lat: ride.pickup.lat, lng: ride.pickup.lng };
    pushEvent("ARRIVED", `Captain arrived at pickup. Share OTP ${ride.otp} to start`);
    changed = true;
  }

  if (ride.status === "IN_PROGRESS") {
    const startEvent = ride.events.find((e) => e.status === "IN_PROGRESS");
    const rideElapsed = startEvent
      ? (Date.now() - new Date(startEvent.timestamp).getTime()) / 1000
      : 0;
    const simulatedTripSec = 28;
    const p = Math.min(1, rideElapsed / simulatedTripSec);
    ride.progressPercent = Math.round(p * 100);
    ride.driverLocation = interpolatePath(ride.routePoints, p);
    ride.driverEtaMin = Math.max(0, Math.ceil((1 - p) * ride.durationMin));
    changed = true;

    if (p >= 1) {
      ride.status = "COMPLETED";
      ride.progressPercent = 100;
      ride.driverEtaMin = 0;
      ride.driverLocation = { lat: ride.drop.lat, lng: ride.drop.lng };
      pushEvent("COMPLETED", "You have arrived at your destination");
      settleWalletIfNeeded(ride);
    }
  }

  if (changed) {
    ride.updatedAt = new Date().toISOString();
  }
  return changed;
}

function settleWalletIfNeeded(ride: Ride): void {
  if (ride.paymentMethod !== "wallet") return;
  const db = getDb();
  const alreadyDebited = db.transactions.some(
    (t) => t.title.includes(ride.bookingCode) && t.type === "debit"
  );
  if (alreadyDebited) return;

  const user = db.users.find((u) => u.id === ride.riderId);
  if (!user) return;
  user.walletBalance = Math.max(0, Number((user.walletBalance - ride.fare).toFixed(2)));
  db.transactions.unshift({
    id: `txn-${crypto.randomUUID()}`,
    userId: user.id,
    type: "debit",
    amount: ride.fare,
    title: `${ride.vehicleName} · ${ride.bookingCode}`,
    subtitle: `${ride.pickup.name || ride.pickup.address.split(",")[0]} to ${ride.drop.name || ride.drop.address.split(",")[0]}`,
    createdAt: new Date().toISOString(),
  });
}

router.post("/estimate", (req, res) => {
  const parsed = estimateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please select valid pickup and drop locations" });
    return;
  }

  const db = getDb();
  const promoCode = parsed.data.promoCode?.trim().toUpperCase();
  const promo = promoCode ? db.promos.find((p) => p.code === promoCode) : undefined;
  const activeConfigs = db.vehicleConfigs?.length ? db.vehicleConfigs : VEHICLE_CONFIGS;
  const result = calculateAllEstimates(parsed.data.pickup, parsed.data.drop, promo, activeConfigs);
  const routePoints = buildRoutePoints(parsed.data.pickup, parsed.data.drop, 28);

  res.json({
    ...result,
    routePoints,
    appliedPromo: promo
      ? { code: promo.code, title: promo.title, description: promo.description }
      : null,
    promoError: promoCode && !promo ? "Invalid promo code" : null,
  });
});

router.post("/book", requireAuth, (req: AuthRequest, res) => {
  const parsed = bookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid booking details" });
    return;
  }

  const db = getDb();
  const user = req.user!;
  const activeConfigs = db.vehicleConfigs?.length ? db.vehicleConfigs : VEHICLE_CONFIGS;
  const config = activeConfigs.find((v) => v.type === parsed.data.vehicleType);
  if (!config) {
    res.status(400).json({ error: "Selected vehicle type is unavailable" });
    return;
  }

  const promoCode = parsed.data.promoCode?.trim().toUpperCase();
  const promo = promoCode ? db.promos.find((p) => p.code === promoCode) : undefined;
  const distanceKm = haversineKm(parsed.data.pickup, parsed.data.drop);
  const estimate = calculateEstimateForVehicle(config, distanceKm, promo);

  if (parsed.data.paymentMethod === "wallet" && user.walletBalance < estimate.totalFare) {
    res.status(400).json({
      error: `Insufficient wallet balance (₹${user.walletBalance}). Please add money or pick UPI/Cash.`,
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const ride: Ride = {
    id: `ride-${crypto.randomUUID()}`,
    bookingCode: generateBookingCode(),
    riderId: user.id,
    riderName: user.name,
    pickup: parsed.data.pickup,
    drop: parsed.data.drop,
    vehicleType: config.type,
    vehicleName: config.name,
    paymentMethod: parsed.data.paymentMethod,
    status: "SEARCHING",
    otp: generateOtp(),
    distanceKm: estimate.distanceKm,
    durationMin: estimate.durationMin,
    baseFare: estimate.baseFare,
    distanceFare: estimate.distanceFare,
    timeFare: estimate.timeFare,
    surgeMultiplier: estimate.surgeMultiplier,
    discount: estimate.discount,
    promoCode: estimate.discount > 0 ? promo?.code : undefined,
    fare: estimate.totalFare,
    scheduledAt: parsed.data.scheduledAt,
    routePoints: buildRoutePoints(parsed.data.pickup, parsed.data.drop, 28),
    progressPercent: 0,
    events: [
      {
        status: "SEARCHING",
        timestamp: nowIso,
        message: "Broadcasting request to nearby Yara captains",
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.rides.unshift(ride);
  saveDb();

  res.status(201).json({ ride });
});

router.get("/active", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const active = db.rides.find(
    (r) =>
      r.riderId === req.user!.id &&
      r.status !== "COMPLETED" &&
      r.status !== "CANCELLED"
  );
  if (active && advanceRideSimulation(active)) {
    saveDb();
  }
  res.json({ ride: active || null });
});

router.get("/", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const statusFilter = String(req.query.status || "").toUpperCase();
  let rides = db.rides.filter((r) => r.riderId === req.user!.id);

  let dirty = false;
  for (const ride of rides) {
    if (advanceRideSimulation(ride)) dirty = true;
  }
  if (dirty) saveDb();

  if (statusFilter && statusFilter !== "ALL") {
    rides = rides.filter((r) => r.status === statusFilter);
  }

  res.json({ rides });
});

router.get("/:id", optionalAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }
  if (advanceRideSimulation(ride)) {
    saveDb();
  }
  res.json({ ride });
});

router.post("/:id/advance", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id && r.riderId === req.user!.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }
  if (ride.status === "COMPLETED" || ride.status === "CANCELLED") {
    res.json({ ride });
    return;
  }

  const pushEvent = (status: RideStatus, message: string) => {
    ride.events.push({ status, timestamp: new Date().toISOString(), message });
  };

  if (ride.status === "SEARCHING") {
    const matched =
      db.captains.find((c) => c.vehicleType === ride.vehicleType && c.isOnline) || db.captains[0];
    ride.captain = matched;
    ride.status = "DRIVER_ASSIGNED";
    ride.driverLocation = { ...matched.currentLocation };
    ride.driverEtaMin = 3;
    pushEvent("DRIVER_ASSIGNED", `${matched.name} accepted your ride`);
  } else if (ride.status === "DRIVER_ASSIGNED" || ride.status === "ARRIVING") {
    ride.status = "ARRIVED";
    ride.driverEtaMin = 0;
    ride.driverLocation = { lat: ride.pickup.lat, lng: ride.pickup.lng };
    pushEvent("ARRIVED", `Captain arrived at pickup. Share OTP ${ride.otp}`);
  } else if (ride.status === "ARRIVED") {
    ride.status = "IN_PROGRESS";
    ride.progressPercent = 12;
    ride.driverLocation = interpolatePath(ride.routePoints, 0.12);
    ride.driverEtaMin = ride.durationMin;
    pushEvent("IN_PROGRESS", "OTP verified. Ride started towards destination");
  } else if (ride.status === "IN_PROGRESS") {
    ride.status = "COMPLETED";
    ride.progressPercent = 100;
    ride.driverEtaMin = 0;
    ride.driverLocation = { lat: ride.drop.lat, lng: ride.drop.lng };
    pushEvent("COMPLETED", "You have arrived at your destination");
    settleWalletIfNeeded(ride);
  }

  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

router.post("/:id/cancel", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id && r.riderId === req.user!.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }
  if (ride.status === "COMPLETED" || ride.status === "IN_PROGRESS") {
    res.status(400).json({ error: "This ride can no longer be cancelled" });
    return;
  }
  ride.status = "CANCELLED";
  ride.cancellationReason = String(req.body?.reason || "Changed my plans").slice(0, 120);
  ride.events.push({
    status: "CANCELLED",
    timestamp: new Date().toISOString(),
    message: `Ride cancelled: ${ride.cancellationReason}`,
  });
  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

const rateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(300).optional(),
});

router.post("/:id/rate", requireAuth, (req: AuthRequest, res) => {
  const parsed = rateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id && r.riderId === req.user!.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }
  ride.rating = parsed.data.rating;
  ride.feedback = parsed.data.feedback?.trim() || undefined;
  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

export default router;

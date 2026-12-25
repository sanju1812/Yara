import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { getDb, saveDb, toPublicUser } from "../store/db";
import { VEHICLE_CONFIGS } from "../data/seed";
import { AuthRequest, requireAdmin } from "../middleware/auth";
import { RideStatus, VehicleType } from "../types";

const router = Router();

// Every admin route requires a valid admin JWT
router.use(requireAdmin);

router.get("/overview", (_req, res) => {
  const db = getDb();
  const rides = db.rides;
  const completedRides = rides.filter((r) => r.status === "COMPLETED");
  const activeRides = rides.filter(
    (r) => r.status !== "COMPLETED" && r.status !== "CANCELLED"
  );
  const cancelledRides = rides.filter((r) => r.status === "CANCELLED");

  const totalRevenue = completedRides.reduce((sum, r) => sum + r.fare, 0);
  const platformCommission = Math.round(totalRevenue * 0.18);
  const totalWalletFloat = db.users.reduce((sum, u) => sum + (u.walletBalance || 0), 0);

  const ratedRides = completedRides.filter((r) => typeof r.rating === "number");
  const avgRating =
    ratedRides.length > 0
      ? Number(
          (
            ratedRides.reduce((sum, r) => sum + (r.rating || 0), 0) / ratedRides.length
          ).toFixed(2)
        )
      : 4.85;

  const byVehicleMap: Record<string, { type: string; rides: number; revenue: number }> = {};
  for (const cfg of db.vehicleConfigs || VEHICLE_CONFIGS) {
    byVehicleMap[cfg.type] = { type: cfg.name, rides: 0, revenue: 0 };
  }
  for (const ride of rides) {
    if (!byVehicleMap[ride.vehicleType]) {
      byVehicleMap[ride.vehicleType] = { type: ride.vehicleName, rides: 0, revenue: 0 };
    }
    byVehicleMap[ride.vehicleType].rides += 1;
    if (ride.status === "COMPLETED") {
      byVehicleMap[ride.vehicleType].revenue += ride.fare;
    }
  }

  res.json({
    stats: {
      totalUsers: db.users.length,
      ridersCount: db.users.filter((u) => u.role === "rider").length,
      adminsCount: db.users.filter((u) => u.role === "admin").length,
      suspendedCount: db.users.filter((u) => u.isSuspended).length,
      totalCaptains: db.captains.length,
      onlineCaptains: db.captains.filter((c) => c.isOnline).length,
      totalRides: rides.length,
      activeRides: activeRides.length,
      completedRides: completedRides.length,
      cancelledRides: cancelledRides.length,
      totalRevenue,
      platformCommission,
      totalWalletFloat,
      avgRating,
      activePromos: db.promos.length,
    },
    revenueByVehicle: Object.values(byVehicleMap),
    recentRides: rides.slice(0, 6),
    recentUsers: db.users.slice(0, 5).map(toPublicUser),
  });
});

// ---- Users Management ----
router.get("/users", (req, res) => {
  const db = getDb();
  const q = String(req.query.q || "").trim().toLowerCase();
  const role = String(req.query.role || "ALL").toUpperCase();

  let users = db.users.map((u) => {
    const userRides = db.rides.filter((r) => r.riderId === u.id);
    const totalSpent = userRides
      .filter((r) => r.status === "COMPLETED")
      .reduce((sum, r) => sum + r.fare, 0);
    return {
      ...toPublicUser(u),
      ridesCount: userRides.length,
      totalSpent,
    };
  });

  if (role !== "ALL") {
    users = users.filter((u) => u.role.toUpperCase() === role);
  }
  if (q) {
    users = users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  }

  res.json({ users });
});

const createUserSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  password: z.string().min(6).max(100),
  role: z.enum(["rider", "captain", "admin"]).default("rider"),
  walletBalance: z.number().min(0).max(100000).optional(),
});

router.post("/users", (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid user details" });
    return;
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: "A user with this email already exists" });
    return;
  }

  const user = {
    id: `user-${crypto.randomUUID()}`,
    name: parsed.data.name.trim(),
    email,
    phone: parsed.data.phone.trim(),
    passwordHash: bcrypt.hashSync(parsed.data.password, 10),
    role: parsed.data.role,
    rating: 5.0,
    walletBalance: parsed.data.walletBalance ?? 0,
    isSuspended: false,
    emergencyContacts: [],
    createdAt: new Date().toISOString(),
  };

  db.users.unshift(user);
  saveDb();
  res.status(201).json({ user: toPublicUser(user) });
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(8).max(20).optional(),
  role: z.enum(["rider", "captain", "admin"]).optional(),
  isSuspended: z.boolean().optional(),
  walletAdjustment: z.number().min(-10000).max(50000).optional(),
});

router.patch("/users/:id", (req: AuthRequest, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update payload" });
    return;
  }

  const db = getDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.id === req.user!.id) {
    if (parsed.data.isSuspended) {
      res.status(400).json({ error: "You cannot suspend your own admin account" });
      return;
    }
    if (parsed.data.role && parsed.data.role !== "admin") {
      res.status(400).json({ error: "You cannot remove your own admin role" });
      return;
    }
  }

  if (parsed.data.name) user.name = parsed.data.name.trim();
  if (parsed.data.phone) user.phone = parsed.data.phone.trim();
  if (parsed.data.role) user.role = parsed.data.role;
  if (typeof parsed.data.isSuspended === "boolean") {
    user.isSuspended = parsed.data.isSuspended;
  }
  if (typeof parsed.data.walletAdjustment === "number" && parsed.data.walletAdjustment !== 0) {
    const adj = parsed.data.walletAdjustment;
    user.walletBalance = Math.max(0, Number((user.walletBalance + adj).toFixed(2)));
    db.transactions.unshift({
      id: `txn-${crypto.randomUUID()}`,
      userId: user.id,
      type: adj > 0 ? "credit" : "debit",
      amount: Math.abs(adj),
      title: adj > 0 ? "Admin Wallet Credit" : "Admin Wallet Adjustment",
      subtitle: `Adjusted by ${req.user!.name}`,
      createdAt: new Date().toISOString(),
    });
  }

  saveDb();
  res.json({ user: toPublicUser(user) });
});

router.delete("/users/:id", (req: AuthRequest, res) => {
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: "You cannot delete your own admin account" });
    return;
  }
  const db = getDb();
  const idx = db.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  db.users.splice(idx, 1);
  saveDb();
  res.json({ ok: true });
});

// ---- Captains Management ----
router.get("/captains", (_req, res) => {
  const db = getDb();
  res.json({ captains: db.captains });
});

const createCaptainSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(8).max(20),
  vehicleType: z.enum(["bike", "auto", "mini", "sedan", "xl", "parcel"]),
  vehicleModel: z.string().min(2).max(60),
  vehicleNumber: z.string().min(4).max(25),
});

router.post("/captains", (req, res) => {
  const parsed = createCaptainSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid captain details" });
    return;
  }
  const db = getDb();
  const captain = {
    id: `cap-${crypto.randomUUID()}`,
    name: parsed.data.name.trim(),
    phone: parsed.data.phone.trim(),
    vehicleType: parsed.data.vehicleType,
    vehicleModel: parsed.data.vehicleModel.trim(),
    vehicleNumber: parsed.data.vehicleNumber.trim().toUpperCase(),
    rating: 4.9,
    tripsCount: 0,
    currentLocation: {
      lat: Number((12.9716 + (Math.random() - 0.5) * 0.05).toFixed(6)),
      lng: Number((77.6186 + (Math.random() - 0.5) * 0.05).toFixed(6)),
    },
    isOnline: true,
  };
  db.captains.unshift(captain);
  saveDb();
  res.status(201).json({ captain });
});

router.patch("/captains/:id", (req, res) => {
  const db = getDb();
  const captain = db.captains.find((c) => c.id === req.params.id);
  if (!captain) {
    res.status(404).json({ error: "Captain not found" });
    return;
  }
  if (typeof req.body?.isOnline === "boolean") captain.isOnline = req.body.isOnline;
  if (typeof req.body?.vehicleModel === "string") captain.vehicleModel = req.body.vehicleModel.trim();
  if (typeof req.body?.vehicleNumber === "string")
    captain.vehicleNumber = req.body.vehicleNumber.trim().toUpperCase();
  saveDb();
  res.json({ captain });
});

router.delete("/captains/:id", (req, res) => {
  const db = getDb();
  db.captains = db.captains.filter((c) => c.id !== req.params.id);
  saveDb();
  res.json({ ok: true });
});

// ---- Rides Oversight ----
router.get("/rides", (req, res) => {
  const db = getDb();
  const status = String(req.query.status || "ALL").toUpperCase();
  const q = String(req.query.q || "").trim().toLowerCase();

  let rides = db.rides;
  if (status !== "ALL") {
    rides = rides.filter((r) => r.status === status);
  }
  if (q) {
    rides = rides.filter(
      (r) =>
        r.bookingCode.toLowerCase().includes(q) ||
        r.riderName.toLowerCase().includes(q) ||
        (r.pickup.name || r.pickup.address).toLowerCase().includes(q) ||
        (r.drop.name || r.drop.address).toLowerCase().includes(q)
    );
  }
  res.json({ rides });
});

const rideStatusSchema = z.object({
  status: z.enum([
    "SEARCHING",
    "DRIVER_ASSIGNED",
    "ARRIVING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
  captainId: z.string().optional(),
});

router.patch("/rides/:id/status", (req, res) => {
  const parsed = rideStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ride status" });
    return;
  }
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }

  if (parsed.data.captainId) {
    const cap = db.captains.find((c) => c.id === parsed.data.captainId);
    if (cap) ride.captain = cap;
  }

  ride.status = parsed.data.status as RideStatus;
  if (parsed.data.status === "COMPLETED") {
    ride.progressPercent = 100;
    ride.driverEtaMin = 0;
  }
  ride.events.push({
    status: parsed.data.status as RideStatus,
    timestamp: new Date().toISOString(),
    message: `Status updated to ${parsed.data.status} by Admin`,
  });
  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

// ---- Promos Management ----
router.get("/promos", (_req, res) => {
  const db = getDb();
  res.json({ promos: db.promos });
});

const promoSchema = z.object({
  code: z.string().min(3).max(20),
  title: z.string().min(2).max(60),
  description: z.string().min(2).max(160),
  discountType: z.enum(["flat", "percent"]),
  value: z.number().min(1).max(1000),
  maxDiscount: z.number().min(1).max(1000),
  minFare: z.number().min(0).max(5000),
  applicableVehicles: z
    .array(z.enum(["bike", "auto", "mini", "sedan", "xl", "parcel"]))
    .optional(),
});

router.post("/promos", (req, res) => {
  const parsed = promoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid promo code" });
    return;
  }
  const db = getDb();
  const code = parsed.data.code.trim().toUpperCase();
  if (db.promos.some((p) => p.code === code)) {
    res.status(409).json({ error: `Promo code ${code} already exists` });
    return;
  }
  const promo = {
    ...parsed.data,
    code,
    applicableVehicles:
      parsed.data.applicableVehicles && parsed.data.applicableVehicles.length > 0
        ? (parsed.data.applicableVehicles as VehicleType[])
        : undefined,
  };
  db.promos.unshift(promo);
  saveDb();
  res.status(201).json({ promo });
});

router.delete("/promos/:code", (req, res) => {
  const db = getDb();
  const code = req.params.code.toUpperCase();
  db.promos = db.promos.filter((p) => p.code !== code);
  saveDb();
  res.json({ ok: true });
});

// ---- Live Vehicle Pricing ----
router.get("/vehicles", (_req, res) => {
  const db = getDb();
  const configs = db.vehicleConfigs?.length ? db.vehicleConfigs : VEHICLE_CONFIGS;
  res.json({ vehicles: configs });
});

const vehicleUpdateSchema = z.object({
  baseFare: z.number().min(1).max(2000).optional(),
  perKm: z.number().min(1).max(500).optional(),
  perMin: z.number().min(0).max(100).optional(),
  minFare: z.number().min(1).max(5000).optional(),
  avgSpeedKmh: z.number().min(5).max(120).optional(),
  etaBaseMin: z.number().min(1).max(60).optional(),
});

router.patch("/vehicles/:type", (req, res) => {
  const parsed = vehicleUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid fare configuration" });
    return;
  }
  const db = getDb();
  if (!db.vehicleConfigs || db.vehicleConfigs.length === 0) {
    db.vehicleConfigs = VEHICLE_CONFIGS.map((v) => ({ ...v }));
  }
  const vehicle = db.vehicleConfigs.find((v) => v.type === req.params.type);
  if (!vehicle) {
    res.status(404).json({ error: "Vehicle category not found" });
    return;
  }
  Object.assign(vehicle, parsed.data);
  saveDb();
  res.json({ vehicle });
});

// ---- Transactions ----
router.get("/transactions", (_req, res) => {
  const db = getDb();
  const enriched = db.transactions.map((t) => {
    const user = db.users.find((u) => u.id === t.userId);
    return {
      ...t,
      userName: user?.name || "Unknown User",
      userEmail: user?.email || "",
    };
  });
  res.json({ transactions: enriched });
});

export default router;

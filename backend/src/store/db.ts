import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { Database, PublicUser, Ride, User } from "../types";
import { POPULAR_LOCATIONS, SEED_CAPTAINS, SEED_PROMOS, VEHICLE_CONFIGS } from "../data/seed";
import { buildRoutePoints } from "../lib/geo";

const DATA_DIR = path.resolve(__dirname, "../../data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function createSeedDatabase(): Database {
  const demoUserId = "user-demo-1";
  const now = Date.now();
  const passwordHash = bcrypt.hashSync("yara1234", 10);

  const demoUser: User = {
    id: demoUserId,
    name: "Aarav Mehta",
    email: "demo@yara.ride",
    phone: "+91 98765 43210",
    passwordHash,
    role: "rider",
    rating: 4.9,
    walletBalance: 650,
    isSuspended: false,
    emergencyContacts: [
      { id: "em-1", name: "Priya Mehta", phone: "+91 98765 11111" },
    ],
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 30).toISOString(),
  };

  const adminUser: User = {
    id: "user-admin-1",
    name: "Yara Admin",
    email: "admin@yara.ride",
    phone: "+91 90000 00001",
    passwordHash: bcrypt.hashSync("YaraAdmin@2026", 10),
    role: "admin",
    rating: 5.0,
    walletBalance: 0,
    isSuspended: false,
    emergencyContacts: [],
    createdAt: new Date(now - 1000 * 60 * 60 * 24 * 60).toISOString(),
  };

  const pickup1 = POPULAR_LOCATIONS[0];
  const drop1 = POPULAR_LOCATIONS[2];
  const pickup2 = POPULAR_LOCATIONS[1];
  const drop2 = POPULAR_LOCATIONS[4];

  const rides: Ride[] = [
    {
      id: "ride-seed-1",
      bookingCode: "YR-94K2MP",
      riderId: demoUserId,
      riderName: demoUser.name,
      pickup: pickup1,
      drop: drop1,
      vehicleType: "bike",
      vehicleName: "Yara Bike",
      paymentMethod: "wallet",
      status: "COMPLETED",
      otp: "4829",
      distanceKm: 6.2,
      durationMin: 14,
      baseFare: 18,
      distanceFare: 47,
      timeFare: 14,
      surgeMultiplier: 1,
      discount: 15,
      promoCode: "BIKE20",
      fare: 64,
      captain: SEED_CAPTAINS[0],
      driverLocation: { lat: drop1.lat, lng: drop1.lng },
      driverEtaMin: 0,
      routePoints: buildRoutePoints(pickup1, drop1),
      progressPercent: 100,
      rating: 5,
      feedback: "Quick pickup and smooth ride!",
      events: [
        { status: "SEARCHING", timestamp: new Date(now - 86400000 * 2).toISOString(), message: "Finding a nearby Yara captain" },
        { status: "DRIVER_ASSIGNED", timestamp: new Date(now - 86400000 * 2 + 15000).toISOString(), message: "Arjun Rao accepted your ride" },
        { status: "IN_PROGRESS", timestamp: new Date(now - 86400000 * 2 + 240000).toISOString(), message: "Ride started after OTP verification" },
        { status: "COMPLETED", timestamp: new Date(now - 86400000 * 2 + 1080000).toISOString(), message: "You arrived at your destination" },
      ],
      createdAt: new Date(now - 86400000 * 2).toISOString(),
      updatedAt: new Date(now - 86400000 * 2 + 1080000).toISOString(),
    },
    {
      id: "ride-seed-2",
      bookingCode: "YR-38X7LQ",
      riderId: demoUserId,
      riderName: demoUser.name,
      pickup: pickup2,
      drop: drop2,
      vehicleType: "mini",
      vehicleName: "Yara Mini",
      paymentMethod: "upi",
      status: "COMPLETED",
      otp: "7315",
      distanceKm: 10.4,
      durationMin: 26,
      baseFare: 50,
      distanceFare: 166,
      timeFare: 52,
      surgeMultiplier: 1,
      discount: 50,
      promoCode: "YARA50",
      fare: 218,
      captain: SEED_CAPTAINS[2],
      driverLocation: { lat: drop2.lat, lng: drop2.lng },
      driverEtaMin: 0,
      routePoints: buildRoutePoints(pickup2, drop2),
      progressPercent: 100,
      rating: 4,
      events: [
        { status: "SEARCHING", timestamp: new Date(now - 86400000 * 5).toISOString(), message: "Finding a nearby Yara captain" },
        { status: "DRIVER_ASSIGNED", timestamp: new Date(now - 86400000 * 5 + 12000).toISOString(), message: "Suresh Nair accepted your ride" },
        { status: "IN_PROGRESS", timestamp: new Date(now - 86400000 * 5 + 300000).toISOString(), message: "Ride started after OTP verification" },
        { status: "COMPLETED", timestamp: new Date(now - 86400000 * 5 + 1860000).toISOString(), message: "You arrived at your destination" },
      ],
      createdAt: new Date(now - 86400000 * 5).toISOString(),
      updatedAt: new Date(now - 86400000 * 5 + 1860000).toISOString(),
    },
  ];

  return {
    users: [adminUser, demoUser],
    savedPlaces: [
      {
        id: "place-home",
        userId: demoUserId,
        label: "Home",
        name: "Indiranagar 100ft Road",
        address: "100 Feet Road, Indiranagar, Bengaluru",
        city: "Bengaluru",
        lat: 12.9719,
        lng: 77.6412,
      },
      {
        id: "place-work",
        userId: demoUserId,
        label: "Work",
        name: "Manyata Tech Park",
        address: "Outer Ring Road, Nagawara, Bengaluru",
        city: "Bengaluru",
        lat: 13.0458,
        lng: 77.6203,
      },
    ],
    captains: SEED_CAPTAINS,
    rides,
    promos: SEED_PROMOS,
    vehicleConfigs: VEHICLE_CONFIGS.map((v) => ({ ...v })),
    transactions: [
      {
        id: "txn-seed-1",
        userId: demoUserId,
        type: "credit",
        amount: 714,
        title: "Wallet Top-up",
        subtitle: "Added via UPI",
        createdAt: new Date(now - 86400000 * 7).toISOString(),
      },
      {
        id: "txn-seed-2",
        userId: demoUserId,
        type: "debit",
        amount: 64,
        title: "Yara Bike · YR-94K2MP",
        subtitle: "Indiranagar to Koramangala",
        createdAt: new Date(now - 86400000 * 2 + 1080000).toISOString(),
      },
    ],
  };
}

let cachedDb: Database | null = null;

export function getDb(): Database {
  if (cachedDb) return cachedDb;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createSeedDatabase();
    saveDb();
    return cachedDb;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    cachedDb = JSON.parse(raw) as Database;
    let migrated = false;
    if (!cachedDb.users.some((u) => u.email.toLowerCase() === "admin@yara.ride")) {
      cachedDb.users.unshift({
        id: "user-admin-1",
        name: "Yara Admin",
        email: "admin@yara.ride",
        phone: "+91 90000 00001",
        passwordHash: bcrypt.hashSync("YaraAdmin@2026", 10),
        role: "admin",
        rating: 5.0,
        walletBalance: 0,
        isSuspended: false,
        emergencyContacts: [],
        createdAt: new Date().toISOString(),
      });
      migrated = true;
    }
    if (!cachedDb.vehicleConfigs || cachedDb.vehicleConfigs.length === 0) {
      cachedDb.vehicleConfigs = VEHICLE_CONFIGS.map((v) => ({ ...v }));
      migrated = true;
    }
    if (migrated) saveDb();
    return cachedDb;
  } catch {
    cachedDb = createSeedDatabase();
    saveDb();
    return cachedDb;
  }
}

export function saveDb(): void {
  if (!cachedDb) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cachedDb, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

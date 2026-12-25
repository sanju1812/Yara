import { Router } from "express";
import { getDb, saveDb } from "../store/db";
import { RideStatus } from "../types";

const router = Router();

router.get("/dashboard", (_req, res) => {
  const db = getDb();
  const captain = db.captains[0];
  const pendingRequests = db.rides.filter(
    (r) => r.status === "SEARCHING" || r.status === "DRIVER_ASSIGNED"
  );
  const completedRides = db.rides.filter((r) => r.status === "COMPLETED");
  const earningsTotal = completedRides.reduce((acc, r) => acc + Math.round(r.fare * 0.82), 0);

  res.json({
    captain,
    pendingRequests,
    stats: {
      todayEarnings: earningsTotal + 640,
      completedTrips: completedRides.length + 7,
      rating: captain.rating,
      acceptanceRate: 96,
    },
  });
});

router.post("/status", (req, res) => {
  const db = getDb();
  const captain = db.captains[0];
  captain.isOnline = Boolean(req.body?.isOnline);
  saveDb();
  res.json({ captain });
});

router.post("/rides/:id/accept", (req, res) => {
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id);
  if (!ride) {
    res.status(404).json({ error: "Ride request not found" });
    return;
  }
  const captain = db.captains[0];
  ride.captain = captain;
  ride.status = "ARRIVING";
  ride.driverEtaMin = 3;
  ride.events.push({
    status: "DRIVER_ASSIGNED" as RideStatus,
    timestamp: new Date().toISOString(),
    message: `${captain.name} accepted from Captain Portal`,
  });
  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

router.post("/rides/:id/complete", (req, res) => {
  const db = getDb();
  const ride = db.rides.find((r) => r.id === req.params.id);
  if (!ride) {
    res.status(404).json({ error: "Ride not found" });
    return;
  }
  ride.status = "COMPLETED";
  ride.progressPercent = 100;
  ride.driverEtaMin = 0;
  ride.events.push({
    status: "COMPLETED",
    timestamp: new Date().toISOString(),
    message: "Trip marked completed by captain",
  });
  ride.updatedAt = new Date().toISOString();
  saveDb();
  res.json({ ride });
});

export default router;

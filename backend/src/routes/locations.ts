import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { POPULAR_LOCATIONS } from "../data/seed";
import { getDb, saveDb } from "../store/db";
import { AuthRequest, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/popular", (_req, res) => {
  res.json({ locations: POPULAR_LOCATIONS });
});

router.get("/search", async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (!query) {
    res.json({ locations: POPULAR_LOCATIONS.slice(0, 8) });
    return;
  }

  const qLower = query.toLowerCase();
  const localMatches = POPULAR_LOCATIONS.filter(
    (loc) =>
      loc.name?.toLowerCase().includes(qLower) ||
      loc.address.toLowerCase().includes(qLower) ||
      loc.city?.toLowerCase().includes(qLower) ||
      loc.category?.toLowerCase().includes(qLower)
  );

  // If we already have strong local matches, return immediately
  if (localMatches.length >= 4 || query.length < 3) {
    res.json({ locations: localMatches.slice(0, 8) });
    return;
  }

  // Optional live geocoding enrichment via OpenStreetMap Nominatim (fails gracefully offline)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "YaraTravelPlatform/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (response.ok) {
      const data = (await response.json()) as Array<{
        display_name: string;
        name?: string;
        lat: string;
        lon: string;
        type?: string;
      }>;
      const remoteMatches = data.map((item) => ({
        name: item.name || item.display_name.split(",")[0],
        address: item.display_name,
        category: item.type || "Place",
        lat: Number(item.lat),
        lng: Number(item.lon),
      }));

      res.json({ locations: [...localMatches, ...remoteMatches].slice(0, 8) });
      return;
    }
  } catch {
    // Graceful fallback to local matches
  }

  res.json({ locations: localMatches.slice(0, 8) });
});

router.get("/reverse", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: "Invalid coordinates" });
    return;
  }

  // Find closest known landmark first
  let closest = POPULAR_LOCATIONS[0];
  let bestDist = Infinity;
  for (const loc of POPULAR_LOCATIONS) {
    const d = Math.hypot(loc.lat - lat, loc.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      closest = loc;
    }
  }

  if (bestDist < 0.008) {
    res.json({
      location: { ...closest, lat, lng },
    });
    return;
  }

  res.json({
    location: {
      name: `Dropped Pin (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      address: `Near ${closest.name || closest.city}, ${closest.city || "India"}`,
      lat,
      lng,
    },
  });
});

router.get("/nearby-captains", (_req, res) => {
  const db = getDb();
  const captains = db.captains
    .filter((c) => c.isOnline)
    .map((c) => {
      // Subtle jitter so nearby vehicles appear alive on poll
      const jitterLat = (Math.random() - 0.5) * 0.0012;
      const jitterLng = (Math.random() - 0.5) * 0.0012;
      return {
        id: c.id,
        vehicleType: c.vehicleType,
        rating: c.rating,
        lat: Number((c.currentLocation.lat + jitterLat).toFixed(6)),
        lng: Number((c.currentLocation.lng + jitterLng).toFixed(6)),
      };
    });
  res.json({ captains });
});

// Saved Places CRUD
const savedPlaceSchema = z.object({
  label: z.string().min(1).max(30),
  name: z.string().optional(),
  address: z.string().min(2).max(200),
  city: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
});

router.get("/saved", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const places = db.savedPlaces.filter((p) => p.userId === req.user!.id);
  res.json({ places });
});

router.post("/saved", requireAuth, (req: AuthRequest, res) => {
  const parsed = savedPlaceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid place details" });
    return;
  }
  const db = getDb();
  const place = {
    id: `place-${crypto.randomUUID()}`,
    userId: req.user!.id,
    ...parsed.data,
  };
  db.savedPlaces.push(place);
  saveDb();
  res.status(201).json({ place });
});

router.delete("/saved/:id", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  db.savedPlaces = db.savedPlaces.filter(
    (p) => !(p.id === req.params.id && p.userId === req.user!.id)
  );
  saveDb();
  res.json({ ok: true });
});

export default router;

import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import locationRoutes from "./routes/locations";
import rideRoutes from "./routes/rides";
import walletRoutes from "./routes/wallet";
import captainRoutes from "./routes/captain";
import adminRoutes from "./routes/admin";
import { getDb } from "./store/db";

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const allowedOrigins = CORS_ORIGIN.split(",").map((s) => s.trim());

function isPrivateLanOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      /^192\.168\.\d+\.\d+$/.test(hostname) ||
      /^10\.\d+\.\d+\.\d+$/.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(hostname)
    );
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || isPrivateLanOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
  })
);
app.use(express.json());

// Initialize database on boot
getDb();

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "yara-backend", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/rides", rideRoutes);
app.use("/api", walletRoutes);
app.use("/api/captain", captainRoutes);
app.use("/api/admin", adminRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[Yara Backend Error]", err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Yara backend API running at http://localhost:${PORT} (LAN enabled)`);
});

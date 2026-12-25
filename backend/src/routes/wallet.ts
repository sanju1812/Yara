import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { getDb, saveDb } from "../store/db";
import { computePromoDiscount } from "../lib/geo";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { VehicleType } from "../types";

const router = Router();

router.get("/promos", (_req, res) => {
  const db = getDb();
  res.json({ promos: db.promos });
});

router.post("/promos/validate", (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase();
  const fare = Number(req.body?.fare || 0);
  const vehicleType = req.body?.vehicleType as VehicleType | undefined;

  const db = getDb();
  const promo = db.promos.find((p) => p.code === code);
  if (!promo) {
    res.status(404).json({ error: "Promo code not found" });
    return;
  }
  if (vehicleType && promo.applicableVehicles && !promo.applicableVehicles.includes(vehicleType)) {
    res.status(400).json({
      error: `This code is valid only on ${promo.applicableVehicles.join(", ").toUpperCase()} rides`,
    });
    return;
  }
  if (fare > 0 && fare < promo.minFare) {
    res.status(400).json({ error: `Minimum fare of ₹${promo.minFare} required for ${promo.code}` });
    return;
  }

  const discount = vehicleType ? computePromoDiscount(fare || promo.minFare, vehicleType, promo) : promo.value;
  res.json({ promo, discount });
});

router.get("/wallet", requireAuth, (req: AuthRequest, res) => {
  const db = getDb();
  const transactions = db.transactions.filter((t) => t.userId === req.user!.id);
  res.json({
    balance: req.user!.walletBalance,
    transactions,
  });
});

const topupSchema = z.object({
  amount: z.number().min(50).max(10000),
  method: z.enum(["upi", "card", "netbanking"]).optional(),
});

router.post("/wallet/topup", requireAuth, (req: AuthRequest, res) => {
  const parsed = topupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter an amount between ₹50 and ₹10,000" });
    return;
  }
  const db = getDb();
  const user = req.user!;
  user.walletBalance = Number((user.walletBalance + parsed.data.amount).toFixed(2));
  const transaction = {
    id: `txn-${crypto.randomUUID()}`,
    userId: user.id,
    type: "credit" as const,
    amount: parsed.data.amount,
    title: "Wallet Top-up",
    subtitle: `Added via ${(parsed.data.method || "upi").toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };
  db.transactions.unshift(transaction);
  saveDb();

  res.json({ balance: user.walletBalance, transaction });
});

export default router;

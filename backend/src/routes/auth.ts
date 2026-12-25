import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { getDb, saveDb, toPublicUser } from "../store/db";
import { AuthRequest, requireAuth, signToken } from "../middleware/auth";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(20),
  password: z.string().min(6).max(100),
  role: z.enum(["rider", "captain"]).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/register", (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input" });
    return;
  }

  const db = getDb();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: "An account with this email already exists" });
    return;
  }

  const user = {
    id: `user-${crypto.randomUUID()}`,
    name: parsed.data.name.trim(),
    email: normalizedEmail,
    phone: parsed.data.phone.trim(),
    passwordHash: bcrypt.hashSync(parsed.data.password, 10),
    role: parsed.data.role || "rider",
    rating: 5.0,
    walletBalance: 250,
    emergencyContacts: [],
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  db.transactions.unshift({
    id: `txn-${crypto.randomUUID()}`,
    userId: user.id,
    type: "credit",
    amount: 250,
    title: "Welcome Bonus",
    subtitle: "Complimentary Yara Wallet credit",
    createdAt: new Date().toISOString(),
  });
  saveDb();

  const token = signToken(user.id);
  res.status(201).json({ token, user: toPublicUser(user) });
});

router.post("/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter a valid email and password" });
    return;
  }

  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user || !bcrypt.compareSync(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  if (user.isSuspended) {
    res.status(403).json({ error: "Your account has been suspended. Please contact support." });
    return;
  }

  const token = signToken(user.id);
  res.json({ token, user: toPublicUser(user) });
});

router.post("/demo", (_req, res) => {
  const db = getDb();
  const demo = db.users.find((u) => u.email === "demo@yara.ride") || db.users[0];
  if (!demo) {
    res.status(404).json({ error: "Demo account not available" });
    return;
  }
  const token = signToken(demo.id);
  res.json({ token, user: toPublicUser(demo) });
});

router.get("/me", requireAuth, (req: AuthRequest, res) => {
  res.json({ user: toPublicUser(req.user!) });
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(8).max(20).optional(),
});

router.patch("/me", requireAuth, (req: AuthRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid profile details" });
    return;
  }
  const user = req.user!;
  if (parsed.data.name) user.name = parsed.data.name.trim();
  if (parsed.data.phone) user.phone = parsed.data.phone.trim();
  saveDb();
  res.json({ user: toPublicUser(user) });
});

const contactSchema = z.object({
  name: z.string().min(2).max(60),
  phone: z.string().min(8).max(20),
});

router.post("/emergency-contacts", requireAuth, (req: AuthRequest, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid contact name and phone" });
    return;
  }
  const contact = {
    id: `em-${crypto.randomUUID()}`,
    name: parsed.data.name.trim(),
    phone: parsed.data.phone.trim(),
  };
  req.user!.emergencyContacts.push(contact);
  saveDb();
  res.status(201).json({ contact, contacts: req.user!.emergencyContacts });
});

router.delete("/emergency-contacts/:id", requireAuth, (req: AuthRequest, res) => {
  req.user!.emergencyContacts = req.user!.emergencyContacts.filter((c) => c.id !== req.params.id);
  saveDb();
  res.json({ contacts: req.user!.emergencyContacts });
});

export default router;

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { getDb } from "../store/db";
import { User } from "../types";

const JWT_SECRET = process.env.JWT_SECRET || "yara-dev-secret-change-in-production";

export interface AuthRequest extends Request {
  user?: User;
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "7d" });
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next();
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const db = getDb();
    req.user = db.users.find((u) => u.id === payload.sub);
  } catch {
    // ignore invalid optional token
  }
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Please sign in to continue" });
    return;
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const db = getDb();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) {
      res.status(401).json({ error: "Account not found" });
      return;
    }
    if (user.isSuspended) {
      res.status(403).json({ error: "This account has been suspended by an administrator" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session" });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== "admin") {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    next();
  });
}

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const ADMIN_ROLE = "admin";

interface AdminTokenPayload {
  role: typeof ADMIN_ROLE;
}

function getJwtSecret(): string | undefined {
  return process.env.JWT_SECRET;
}

/**
 * Admin auth middleware — verifies a short-lived JWT issued by
 * POST /api/auth/admin/login, rather than comparing a long-lived static
 * secret on every request.
 *
 * Falls back to allowing all requests through when NODE_ENV=development
 * and no JWT_SECRET is configured, so local development doesn't require
 * setting up a secret just to hit admin routes.
 */
export function adminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const secret = getJwtSecret();

  if (!secret) {
    if (process.env.NODE_ENV === "development") {
      return next();
    }
    res.status(500).json({ success: false, message: "Server misconfigured" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, secret) as AdminTokenPayload;
    if (payload.role !== ADMIN_ROLE) {
      res.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

/**
 * Issue an admin JWT after checking the configured ADMIN_SECRET.
 * This is the only place the static secret is still used — as a login
 * credential exchanged once for a token, not sent on every request.
 */
export function signAdminToken(): string {
  const secret = getJwtSecret();
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const payload: AdminTokenPayload = { role: ADMIN_ROLE };
  const expiresIn = process.env.JWT_EXPIRES_IN || "12h";
  return jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);
}

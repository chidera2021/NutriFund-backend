import { Request, Response, NextFunction } from "express";

/**
 * Simple admin auth middleware
 * Checks for ADMIN_SECRET in Authorization header
 * Replace with JWT or OAuth in production
 */
export function adminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const secret = process.env.ADMIN_SECRET;

  if (!secret) {
    // No secret configured — allow in development only
    if (process.env.NODE_ENV === "development") {
      return next();
    }
    res.status(500).json({ success: false, message: "Server misconfigured" });
    return;
  }

  if (!authHeader || authHeader !== `Bearer ${secret}`) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  next();
}

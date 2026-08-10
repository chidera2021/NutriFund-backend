import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { signAdminToken } from "../middlewares/auth.middleware";
import { createError } from "../middlewares/error.middleware";

const AdminLoginSchema = z.object({
  secret: z.string().min(1),
});

/**
 * POST /api/auth/admin/login
 * Exchange the static ADMIN_SECRET for a short-lived JWT. The secret is
 * only ever sent once per session instead of on every admin request.
 */
export async function adminLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { secret } = AdminLoginSchema.parse(req.body);
    const expected = process.env.ADMIN_SECRET;

    if (!expected || secret !== expected) {
      return next(createError("Invalid credentials", 401));
    }

    const token = signAdminToken();
    res.json({
      success: true,
      data: { token, expiresIn: process.env.JWT_EXPIRES_IN || "12h" },
    });
  } catch (err) {
    next(err);
  }
}

import { Router } from "express";
import rateLimit from "express-rate-limit";
import { adminLogin } from "../controllers/auth.controller";

const router = Router();

// Tight limit — this endpoint's only job is checking a shared secret, so
// it's a natural brute-force target.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, message: "Too many login attempts, try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/admin/login", loginLimiter, adminLogin);

export default router;

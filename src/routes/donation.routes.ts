import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  getDonations,
  createDonation,
  getDonationById,
} from "../controllers/donation.controller";

const router = Router();

// POST /donations has no auth (anyone with a wallet can submit a donation
// record) and each request triggers a Horizon lookup, so it needs a
// tighter limit than the general API-wide rate limiter in server.ts —
// otherwise it's an easy way to spam duplicate-record attempts or hammer
// Horizon through this backend.
const createDonationLimiter = rateLimit({
  windowMs: parseInt(process.env.DONATION_RATE_LIMIT_WINDOW_MS || "900000"),
  max: parseInt(process.env.DONATION_RATE_LIMIT_MAX || "10"),
  message: {
    success: false,
    message: "Too many donation submissions, please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/", getDonations);
router.post("/", createDonationLimiter, createDonation);
router.get("/:id", getDonationById);

export default router;

import { Router } from "express";
import {
  getDonations,
  createDonation,
  getDonationById,
} from "../controllers/donation.controller";

const router = Router();

router.get("/", getDonations);
router.post("/", createDonation);
router.get("/:id", getDonationById);

export default router;

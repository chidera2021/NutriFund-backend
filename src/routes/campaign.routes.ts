import { Router } from "express";
import {
  getCampaigns,
  getCampaignById,
  createCampaign,
  updateCampaign,
  deleteCampaign,
} from "../controllers/campaign.controller";
import { adminAuth } from "../middlewares/auth.middleware";

const router = Router();

// Public routes
router.get("/", getCampaigns);
router.get("/:id", getCampaignById);

// Admin-only routes
router.post("/", adminAuth, createCampaign);
router.patch("/:id", adminAuth, updateCampaign);
router.delete("/:id", adminAuth, deleteCampaign);

export default router;

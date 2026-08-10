import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { createError } from "../middlewares/error.middleware";

// ─── Validation Schemas ───────────────────────────────────────────────────────

const CreateCampaignSchema = z.object({
  title: z.string().min(5).max(120),
  description: z.string().min(20).max(2000),
  organizationName: z.string().min(2).max(100),
  organizationLogo: z.string().url().optional(),
  targetAmount: z.number().positive(),
  currency: z.enum(["XLM", "USDC"]).default("XLM"),
  category: z.enum([
    "child_nutrition",
    "food_outreach",
    "community_feeding",
    "emergency_relief",
    "school_meals",
    "maternal_health",
  ]),
  location: z.string().min(2).max(100),
  imageUrl: z.string().url().optional(),
  stellarAddress: z.string().length(56),
  endDate: z.string().datetime().optional(),
});

const UpdateCampaignSchema = CreateCampaignSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// ─── Controllers ──────────────────────────────────────────────────────────────

/** GET /api/campaigns */
export async function getCampaigns(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 12, 50);
    const skip = (page - 1) * limit;
    const category = req.query.category as string | undefined;
    const search = req.query.search as string | undefined;

    const where = {
      isActive: true,
      ...(category && { category: category as never }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" as const } },
          { organizationName: { contains: search, mode: "insensitive" as const } },
        ],
      }),
    };

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { donations: true } } },
      }),
      prisma.campaign.count({ where }),
    ]);

    res.json({
      success: true,
      data: campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/campaigns/:id */
export async function getCampaignById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: req.params.id },
      include: {
        donations: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!campaign) {
      return next(createError("Campaign not found", 404));
    }

    // GET /api/donations masks the donor address for anonymous donations;
    // this endpoint embeds the same donation rows but skipped that step,
    // so a campaign page would leak the real Stellar address of anyone
    // who donated anonymously to it.
    const sanitized = {
      ...campaign,
      donations: campaign.donations.map((d) => ({
        ...d,
        donorAddress: d.isAnonymous ? "Anonymous" : d.donorAddress,
      })),
    };

    res.json({ success: true, data: sanitized });
  } catch (err) {
    next(err);
  }
}

/** POST /api/campaigns (admin) */
export async function createCampaign(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = CreateCampaignSchema.parse(req.body);

    const campaign = await prisma.campaign.create({
      data: {
        ...data,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
    });

    res.status(201).json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/campaigns/:id (admin) */
export async function updateCampaign(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = UpdateCampaignSchema.parse(req.body);

    const campaign = await prisma.campaign.update({
      where: { id: req.params.id },
      data: {
        ...data,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      },
    });

    res.json({ success: true, data: campaign });
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/campaigns/:id (admin) */
export async function deleteCampaign(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.campaign.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    res.json({ success: true, message: "Campaign deactivated" });
  } catch (err) {
    next(err);
  }
}

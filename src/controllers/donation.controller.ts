import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { verifyDonationPayment } from "../services/stellar.service";
import { createError } from "../middlewares/error.middleware";
import { logger } from "../utils/logger";

// ─── Validation Schema ────────────────────────────────────────────────────────

const CreateDonationSchema = z.object({
  campaignId: z.string().min(1),
  donorAddress: z.string().length(56),
  amount: z.number().positive(),
  currency: z.enum(["XLM", "USDC"]).default("XLM"),
  txHash: z.string().min(60).max(70),
  message: z.string().max(200).optional(),
  isAnonymous: z.boolean().default(false),
});

// ─── Controllers ──────────────────────────────────────────────────────────────

/** GET /api/donations */
export async function getDonations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const skip = (page - 1) * limit;
    const campaignId = req.query.campaignId as string | undefined;
    const donorAddress = req.query.donorAddress as string | undefined;

    const where = {
      ...(campaignId && { campaignId }),
      ...(donorAddress && { donorAddress }),
    };

    const [donations, total] = await Promise.all([
      prisma.donation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          campaign: { select: { title: true } },
        },
      }),
      prisma.donation.count({ where }),
    ]);

    // Mask donor address for anonymous donations
    const sanitized = donations.map((d) => ({
      ...d,
      donorAddress: d.isAnonymous ? "Anonymous" : d.donorAddress,
    }));

    res.json({
      success: true,
      data: sanitized,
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

/** POST /api/donations */
export async function createDonation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = CreateDonationSchema.parse(req.body);

    // Ensure campaign exists and is active
    const campaign = await prisma.campaign.findUnique({
      where: { id: data.campaignId },
    });

    if (!campaign) {
      return next(createError("Campaign not found", 404));
    }

    if (!campaign.isActive) {
      return next(createError("Campaign is no longer active", 400));
    }

    // Prevent duplicate tx hash
    const existing = await prisma.donation.findUnique({
      where: { txHash: data.txHash },
    });

    if (existing) {
      return next(createError("Transaction already recorded", 409));
    }

    // Record the donation as unverified. Campaign totals are only updated
    // once verification confirms this is a real payment to this campaign
    // (see below) — crediting totals up front would let an unverified or
    // outright fabricated tx hash inflate raisedAmount/donorCount with no
    // way to roll back once the background check fails.
    const donation = await prisma.donation.create({ data });

    // Background verification — confirms the tx hash is a real payment to
    // this campaign's address, for the claimed amount and asset, not just
    // that the hash exists.
    verifyDonationPayment(data.txHash, {
      destination: campaign.stellarAddress,
      amount: data.amount,
      asset: data.currency,
    })
      .then(async (txDetails) => {
        if (txDetails) {
          await prisma.$transaction([
            prisma.donation.update({
              where: { id: donation.id },
              data: { verified: true },
            }),
            prisma.campaign.update({
              where: { id: data.campaignId },
              data: {
                raisedAmount: { increment: data.amount },
                donorCount: { increment: 1 },
              },
            }),
          ]);
          logger.info(`Donation ${donation.id} verified on Stellar`);
        } else {
          logger.warn(
            `Donation ${donation.id} (tx ${data.txHash}) could not be verified against campaign ${campaign.id}`
          );
        }
      })
      .catch((err) => logger.warn(`Background verification failed: ${err}`));

    res.status(201).json({ success: true, data: donation });
  } catch (err) {
    next(err);
  }
}

/** GET /api/donations/:id */
export async function getDonationById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const donation = await prisma.donation.findUnique({
      where: { id: req.params.id },
      include: { campaign: { select: { title: true, organizationName: true } } },
    });

    if (!donation) {
      return next(createError("Donation not found", 404));
    }

    res.json({
      success: true,
      data: {
        ...donation,
        donorAddress: donation.isAnonymous ? "Anonymous" : donation.donorAddress,
      },
    });
  } catch (err) {
    next(err);
  }
}

import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/database";

/** GET /api/stats — platform-wide statistics */
export async function getStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [totalDonations, activeCampaigns, aggregates] = await Promise.all([
      prisma.donation.count(),
      prisma.campaign.count({ where: { isActive: true } }),
      prisma.donation.aggregate({ _sum: { amount: true } }),
    ]);

    // Count unique donors
    const uniqueDonors = await prisma.donation.groupBy({
      by: ["donorAddress"],
      where: { isAnonymous: false },
    });

    res.json({
      success: true,
      data: {
        totalDonations,
        totalRaised: aggregates._sum.amount || 0,
        activeCampaigns,
        totalDonors: uniqueDonors.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

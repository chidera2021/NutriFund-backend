import { Request, Response } from "express";
import { prisma } from "../config/database";
import { logger } from "../utils/logger";

/**
 * GET /health
 * Previously always returned 200 regardless of whether the API could
 * actually reach its database — a load balancer or uptime check would
 * report "healthy" right up until the first request that needed Prisma.
 * Probe the database with a trivial query and reflect its real state.
 */
export async function getHealth(_req: Request, res: Response): Promise<void> {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", timestamp, database: "connected" });
  } catch (err) {
    logger.error("Health check failed: database unreachable", err);
    res.status(503).json({ status: "error", timestamp, database: "unreachable" });
  }
}

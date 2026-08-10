import { Request, NextFunction } from "express";
import {
  getCampaigns,
  getCampaignById,
  createCampaign,
} from "../campaign.controller";
import { prisma } from "../../config/database";
import { mockResponse } from "../../__tests__/testUtils";

jest.mock("../../config/database");

const validPayload = {
  title: "Feed 100 Children in Kaduna",
  description: "A".repeat(30),
  organizationName: "Test Org",
  targetAmount: 5000,
  category: "school_meals",
  location: "Kaduna, Nigeria",
  stellarAddress: "G".repeat(56),
};

describe("campaign.controller", () => {
  describe("getCampaigns", () => {
    it("returns campaigns with pagination metadata", async () => {
      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([{ id: "1" }]);
      (prisma.campaign.count as jest.Mock).mockResolvedValue(1);

      const req = { query: {} } as unknown as Request;
      const res = mockResponse();
      const next = jest.fn();

      await getCampaigns(req, res, next as NextFunction);

      expect(next).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: [{ id: "1" }],
          pagination: expect.objectContaining({ page: 1, total: 1 }),
        })
      );
    });

    it("builds a category + search filter", async () => {
      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.campaign.count as jest.Mock).mockResolvedValue(0);

      const req = {
        query: { category: "school_meals", search: "kids" },
      } as unknown as Request;

      await getCampaigns(req, mockResponse(), jest.fn() as NextFunction);

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isActive: true,
            category: "school_meals",
            OR: expect.any(Array),
          }),
        })
      );
    });

    it("caps limit at 50 regardless of the requested value", async () => {
      (prisma.campaign.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.campaign.count as jest.Mock).mockResolvedValue(0);

      const req = { query: { limit: "500" } } as unknown as Request;
      await getCampaigns(req, mockResponse(), jest.fn() as NextFunction);

      expect(prisma.campaign.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 50 })
      );
    });
  });

  describe("getCampaignById", () => {
    it("calls next with a 404 error when the campaign doesn't exist", async () => {
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(null);

      const req = { params: { id: "missing" } } as unknown as Request;
      const res = mockResponse();
      const next = jest.fn();

      await getCampaignById(req, res, next as NextFunction);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 404 })
      );
      expect(res.json).not.toHaveBeenCalled();
    });

    it("returns the campaign with its recent donations", async () => {
      const campaign = { id: "c1", title: "Test", donations: [] };
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(campaign);

      const req = { params: { id: "c1" } } as unknown as Request;
      const res = mockResponse();

      await getCampaignById(req, res, jest.fn() as NextFunction);

      expect(res.json).toHaveBeenCalledWith({ success: true, data: campaign });
    });

    it("masks the donor address on anonymous donations in the embedded feed", async () => {
      const campaign = {
        id: "c1",
        title: "Test",
        donations: [
          { id: "d1", donorAddress: "GSECRET", isAnonymous: true },
          { id: "d2", donorAddress: "GPUBLIC", isAnonymous: false },
        ],
      };
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(campaign);

      const req = { params: { id: "c1" } } as unknown as Request;
      const res = mockResponse();

      await getCampaignById(req, res, jest.fn() as NextFunction);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          donations: [
            expect.objectContaining({ id: "d1", donorAddress: "Anonymous" }),
            expect.objectContaining({ id: "d2", donorAddress: "GPUBLIC" }),
          ],
        }),
      });
    });
  });

  describe("createCampaign", () => {
    it("rejects an invalid payload without touching the database", async () => {
      const req = { body: { title: "short" } } as unknown as Request;
      const next = jest.fn();

      await createCampaign(req, mockResponse(), next as NextFunction);

      expect(next).toHaveBeenCalled();
      expect(prisma.campaign.create).not.toHaveBeenCalled();
    });

    it("creates a campaign from a valid payload", async () => {
      (prisma.campaign.create as jest.Mock).mockResolvedValue({
        id: "c1",
        ...validPayload,
      });

      const req = { body: validPayload } as unknown as Request;
      const res = mockResponse();

      await createCampaign(req, res, jest.fn() as NextFunction);

      expect(prisma.campaign.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ title: validPayload.title }),
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });
});

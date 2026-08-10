import { Request, NextFunction } from "express";
import {
  getDonations,
  createDonation,
} from "../donation.controller";
import { prisma } from "../../config/database";
import { verifyDonationPayment } from "../../services/stellar.service";
import { mockResponse, flushPromises } from "../../__tests__/testUtils";

jest.mock("../../config/database");
jest.mock("../../services/stellar.service");

const STELLAR_ADDR = "G".repeat(56);

const validBody = {
  campaignId: "c1",
  donorAddress: STELLAR_ADDR,
  amount: 10,
  txHash: "a".repeat(64),
};

describe("donation.controller", () => {
  describe("getDonations", () => {
    it("filters by donorAddress when provided", async () => {
      (prisma.donation.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.donation.count as jest.Mock).mockResolvedValue(0);

      const req = {
        query: { donorAddress: STELLAR_ADDR },
      } as unknown as Request;

      await getDonations(req, mockResponse(), jest.fn() as NextFunction);

      expect(prisma.donation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ donorAddress: STELLAR_ADDR }),
        })
      );
    });

    it("masks the donor address on anonymous donations", async () => {
      (prisma.donation.findMany as jest.Mock).mockResolvedValue([
        { id: "d1", donorAddress: STELLAR_ADDR, isAnonymous: true },
      ]);
      (prisma.donation.count as jest.Mock).mockResolvedValue(1);

      const req = { query: {} } as unknown as Request;
      const res = mockResponse();

      await getDonations(req, res, jest.fn() as NextFunction);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          data: [expect.objectContaining({ donorAddress: "Anonymous" })],
        })
      );
    });
  });

  describe("createDonation", () => {
    it("rejects when the campaign doesn't exist", async () => {
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(null);
      const next = jest.fn();

      await createDonation(
        { body: validBody } as unknown as Request,
        mockResponse(),
        next as NextFunction
      );

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 404 })
      );
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it("rejects when the campaign is inactive", async () => {
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: "c1",
        isActive: false,
      });
      const next = jest.fn();

      await createDonation(
        { body: validBody } as unknown as Request,
        mockResponse(),
        next as NextFunction
      );

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 400 })
      );
    });

    it("rejects a duplicate tx hash", async () => {
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue({
        id: "c1",
        isActive: true,
        stellarAddress: STELLAR_ADDR,
      });
      (prisma.donation.findUnique as jest.Mock).mockResolvedValue({ id: "existing" });
      const next = jest.fn();

      await createDonation(
        { body: validBody } as unknown as Request,
        mockResponse(),
        next as NextFunction
      );

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 409 })
      );
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it("creates the donation as unverified without crediting campaign totals up front", async () => {
      const campaign = { id: "c1", isActive: true, stellarAddress: STELLAR_ADDR };
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(campaign);
      (prisma.donation.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.donation.create as jest.Mock).mockResolvedValue({
        id: "d1",
        ...validBody,
      });
      (verifyDonationPayment as jest.Mock).mockResolvedValue(null); // pending forever in this test

      const res = mockResponse();
      await createDonation(
        { body: validBody } as unknown as Request,
        res,
        jest.fn() as NextFunction
      );

      expect(prisma.donation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ campaignId: "c1" }),
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
      // No synchronous campaign total update before verification resolves.
      expect(prisma.campaign.update).not.toHaveBeenCalled();
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("credits campaign totals atomically once verification succeeds", async () => {
      const campaign = { id: "c1", isActive: true, stellarAddress: STELLAR_ADDR };
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(campaign);
      (prisma.donation.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.donation.create as jest.Mock).mockResolvedValue({
        id: "d1",
        ...validBody,
      });
      (verifyDonationPayment as jest.Mock).mockResolvedValue({ hash: validBody.txHash });
      (prisma.donation.update as jest.Mock).mockReturnValue({});
      (prisma.campaign.update as jest.Mock).mockReturnValue({});
      (prisma.$transaction as jest.Mock).mockResolvedValue([{}, {}]);

      await createDonation(
        { body: validBody } as unknown as Request,
        mockResponse(),
        jest.fn() as NextFunction
      );

      // The verification call is fire-and-forget; let its promise chain settle.
      await flushPromises();

      expect(verifyDonationPayment).toHaveBeenCalledWith(validBody.txHash, {
        destination: STELLAR_ADDR,
        amount: validBody.amount,
        asset: "XLM",
      });
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.anything(),
        expect.anything(),
      ]);
    });

    it("never calls $transaction when verification fails to match", async () => {
      const campaign = { id: "c1", isActive: true, stellarAddress: STELLAR_ADDR };
      (prisma.campaign.findUnique as jest.Mock).mockResolvedValue(campaign);
      (prisma.donation.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.donation.create as jest.Mock).mockResolvedValue({
        id: "d1",
        ...validBody,
      });
      (verifyDonationPayment as jest.Mock).mockResolvedValue(null);

      await createDonation(
        { body: validBody } as unknown as Request,
        mockResponse(),
        jest.fn() as NextFunction
      );

      await flushPromises();

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });
});

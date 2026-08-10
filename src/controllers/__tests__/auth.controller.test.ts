import { Request, NextFunction } from "express";
import { adminLogin } from "../auth.controller";
import { mockResponse } from "../../__tests__/testUtils";

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV, ADMIN_SECRET: "correct-secret", JWT_SECRET: "jwt-secret" };
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe("adminLogin", () => {
  it("rejects an empty payload", async () => {
    const next = jest.fn();
    await adminLogin(
      { body: {} } as unknown as Request,
      mockResponse(),
      next as NextFunction
    );
    expect(next).toHaveBeenCalled();
  });

  it("rejects the wrong secret with a 401", async () => {
    const next = jest.fn();
    await adminLogin(
      { body: { secret: "wrong" } } as unknown as Request,
      mockResponse(),
      next as NextFunction
    );
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it("issues a token for the correct secret", async () => {
    const res = mockResponse();
    await adminLogin(
      { body: { secret: "correct-secret" } } as unknown as Request,
      res,
      jest.fn() as NextFunction
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ token: expect.any(String) }),
      })
    );
  });
});

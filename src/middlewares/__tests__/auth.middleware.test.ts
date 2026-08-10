import { Request, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { adminAuth, signAdminToken } from "../auth.middleware";
import { mockResponse } from "../../__tests__/testUtils";

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...ORIGINAL_ENV };
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

function req(headers: Record<string, string> = {}): Request {
  return { headers } as unknown as Request;
}

describe("adminAuth", () => {
  it("allows requests through in development with no JWT_SECRET configured", () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = "development";
    const next = jest.fn();

    adminAuth(req(), mockResponse(), next as NextFunction);

    expect(next).toHaveBeenCalled();
  });

  it("500s when misconfigured outside development", () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = "production";
    const res = mockResponse();
    const next = jest.fn();

    adminAuth(req(), res, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(next).not.toHaveBeenCalled();
  });

  it("401s when no Authorization header is present", () => {
    process.env.JWT_SECRET = "test-secret";
    const res = mockResponse();
    const next = jest.fn();

    adminAuth(req(), res, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("401s on an invalid or expired token", () => {
    process.env.JWT_SECRET = "test-secret";
    const res = mockResponse();
    const next = jest.fn();

    adminAuth(
      req({ authorization: "Bearer not-a-real-token" }),
      res,
      next as NextFunction
    );

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("403s on a validly-signed token with the wrong role", () => {
    process.env.JWT_SECRET = "test-secret";
    const token = jwt.sign({ role: "donor" }, "test-secret");
    const res = mockResponse();
    const next = jest.fn();

    adminAuth(req({ authorization: `Bearer ${token}` }), res, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next() for a valid admin token", () => {
    process.env.JWT_SECRET = "test-secret";
    const token = signAdminToken();
    const next = jest.fn();

    adminAuth(req({ authorization: `Bearer ${token}` }), mockResponse(), next as NextFunction);

    expect(next).toHaveBeenCalled();
  });
});

describe("signAdminToken", () => {
  it("throws when JWT_SECRET isn't configured", () => {
    delete process.env.JWT_SECRET;
    expect(() => signAdminToken()).toThrow();
  });

  it("produces a token that verifies with role admin", () => {
    process.env.JWT_SECRET = "test-secret";
    const token = signAdminToken();
    const decoded = jwt.verify(token, "test-secret");
    expect(decoded).toMatchObject({ role: "admin" });
  });
});

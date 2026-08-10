import { Request } from "express";
import { getHealth } from "../health.controller";
import { prisma } from "../../config/database";
import { mockResponse } from "../../__tests__/testUtils";

jest.mock("../../config/database");

describe("getHealth", () => {
  it("returns 200 and database: connected when the DB responds", async () => {
    (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ "?column?": 1 }]);
    const res = mockResponse();

    await getHealth({} as Request, res);

    expect(res.status).not.toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: "ok", database: "connected" })
    );
  });

  it("returns 503 and database: unreachable when the query fails", async () => {
    (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error("connection refused"));
    const res = mockResponse();

    await getHealth({} as Request, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: "error", database: "unreachable" })
    );
  });
});

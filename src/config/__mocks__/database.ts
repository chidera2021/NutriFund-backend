// Manual Jest mock for the Prisma client singleton. Controllers import
// `prisma` from this module, so `jest.mock("../../config/database")` in a
// test file swaps in this object — every method used anywhere in src/ needs
// a jest.fn() here or the mock will silently return undefined.
export const prisma = {
  campaign: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  donation: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    aggregate: jest.fn(),
    groupBy: jest.fn(),
  },
  $transaction: jest.fn(),
  $queryRaw: jest.fn(),
};

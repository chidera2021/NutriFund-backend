const mockTransactionCall = jest.fn();
const mockOperationsCall = jest.fn();
const mockLoadAccount = jest.fn();

jest.mock("@stellar/stellar-sdk", () => ({
  Horizon: {
    Server: jest.fn().mockImplementation(() => ({
      transactions: () => ({
        transaction: () => ({ call: mockTransactionCall }),
      }),
      operations: () => ({
        forTransaction: () => ({ call: mockOperationsCall }),
      }),
      loadAccount: mockLoadAccount,
    })),
  },
}));

import {
  verifyTransaction,
  verifyDonationPayment,
  accountExists,
} from "../stellar.service";

const DEST = "G".repeat(56);

function mockNativePayment(amount = "10.0000000", to = DEST) {
  mockTransactionCall.mockResolvedValue({
    hash: "abc123",
    created_at: "2024-01-01T00:00:00Z",
  });
  mockOperationsCall.mockResolvedValue({
    records: [
      {
        type: "payment",
        from: "GSOURCE" + "A".repeat(49),
        to,
        amount,
        asset_type: "native",
      },
    ],
  });
}

describe("verifyTransaction", () => {
  it("returns null when the tx has no payment operation", async () => {
    mockTransactionCall.mockResolvedValue({ hash: "abc", created_at: "now" });
    mockOperationsCall.mockResolvedValue({
      records: [{ type: "create_account" }],
    });

    expect(await verifyTransaction("abc")).toBeNull();
  });

  it("returns null and doesn't throw when Horizon lookup fails", async () => {
    mockTransactionCall.mockRejectedValue(new Error("not found"));

    expect(await verifyTransaction("missing")).toBeNull();
  });

  it("parses a native XLM payment into TransactionDetails", async () => {
    mockNativePayment();

    const result = await verifyTransaction("abc123");

    expect(result).toEqual(
      expect.objectContaining({
        hash: "abc123",
        destinationAccount: DEST,
        amount: "10.0000000",
        asset: "XLM",
      })
    );
  });
});

describe("verifyDonationPayment", () => {
  it("matches when destination, amount, and asset all agree", async () => {
    mockNativePayment("10.0000000", DEST);

    const result = await verifyDonationPayment("abc123", {
      destination: DEST,
      amount: 10,
      asset: "XLM",
    });

    expect(result).not.toBeNull();
  });

  it("rejects a payment to a different destination", async () => {
    mockNativePayment("10.0000000", DEST);

    const result = await verifyDonationPayment("abc123", {
      destination: "G" + "X".repeat(55),
      amount: 10,
      asset: "XLM",
    });

    expect(result).toBeNull();
  });

  it("rejects an amount mismatch beyond tolerance", async () => {
    mockNativePayment("5.0000000", DEST);

    const result = await verifyDonationPayment("abc123", {
      destination: DEST,
      amount: 10,
      asset: "XLM",
    });

    expect(result).toBeNull();
  });

  it("rejects an asset mismatch", async () => {
    mockNativePayment("10.0000000", DEST);

    const result = await verifyDonationPayment("abc123", {
      destination: DEST,
      amount: 10,
      asset: "USDC",
    });

    expect(result).toBeNull();
  });

  it("returns null when the underlying transaction can't be found at all", async () => {
    mockTransactionCall.mockRejectedValue(new Error("not found"));

    const result = await verifyDonationPayment("missing", {
      destination: DEST,
      amount: 10,
      asset: "XLM",
    });

    expect(result).toBeNull();
  });
});

describe("accountExists", () => {
  it("returns true when the account loads", async () => {
    mockLoadAccount.mockResolvedValue({ id: DEST });
    expect(await accountExists(DEST)).toBe(true);
  });

  it("returns false when loading the account throws", async () => {
    mockLoadAccount.mockRejectedValue(new Error("404"));
    expect(await accountExists(DEST)).toBe(false);
  });
});

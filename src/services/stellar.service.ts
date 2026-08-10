/**
 * Stellar verification service
 * Verifies that a transaction hash exists and matches expected parameters
 */

import { Horizon } from "@stellar/stellar-sdk";
import { logger } from "../utils/logger";

const HORIZON_URL =
  process.env.HORIZON_URL || "https://horizon-testnet.stellar.org";

const server = new Horizon.Server(HORIZON_URL);

export interface TransactionDetails {
  hash: string;
  sourceAccount: string;
  destinationAccount: string;
  amount: string;
  asset: string;
  memo?: string;
  createdAt: string;
}

/**
 * Verify a Stellar payment transaction
 * Returns transaction details if valid, null if not found
 */
export async function verifyTransaction(
  txHash: string
): Promise<TransactionDetails | null> {
  try {
    const tx = await server.transactions().transaction(txHash).call();

    // Parse operations to find payment
    const ops = await server
      .operations()
      .forTransaction(txHash)
      .call();

    const paymentOp = ops.records.find(
      (op: { type: string }) => op.type === "payment"
    ) as {
      type: string;
      from: string;
      to: string;
      amount: string;
      asset_type: string;
      asset_code?: string;
    } | undefined;

    if (!paymentOp) return null;

    return {
      hash: tx.hash,
      sourceAccount: paymentOp.from,
      destinationAccount: paymentOp.to,
      amount: paymentOp.amount,
      asset:
        paymentOp.asset_type === "native"
          ? "XLM"
          : paymentOp.asset_code || "UNKNOWN",
      memo: tx.memo || undefined,
      createdAt: tx.created_at,
    };
  } catch (err) {
    logger.warn(`Transaction verification failed for ${txHash}: ${err}`);
    return null;
  }
}

/**
 * Check if a Stellar account exists
 */
export async function accountExists(publicKey: string): Promise<boolean> {
  try {
    await server.loadAccount(publicKey);
    return true;
  } catch {
    return false;
  }
}

/** Fields a donation record claims about its on-chain payment. */
export interface ExpectedPayment {
  destination: string;
  amount: number;
  asset: string;
}

// Horizon amounts are decimal strings; guard against float drift from
// repeated arithmetic rather than requiring an exact string match.
const AMOUNT_TOLERANCE = 0.0000001;

/**
 * Verify that a transaction hash corresponds to a real Stellar payment
 * *to the expected recipient, for the expected amount and asset* — not
 * just that the hash exists. A donor could otherwise submit a real tx
 * hash for a payment to any address, of any size, and have it accepted
 * as proof of donating to this campaign.
 *
 * Returns the verified transaction details on a match, or null if the
 * transaction can't be found or doesn't match what was claimed.
 */
export async function verifyDonationPayment(
  txHash: string,
  expected: ExpectedPayment
): Promise<TransactionDetails | null> {
  const txDetails = await verifyTransaction(txHash);
  if (!txDetails) return null;

  if (txDetails.destinationAccount !== expected.destination) {
    logger.warn(
      `Tx ${txHash} destination mismatch: expected ${expected.destination}, got ${txDetails.destinationAccount}`
    );
    return null;
  }

  if (txDetails.asset !== expected.asset) {
    logger.warn(
      `Tx ${txHash} asset mismatch: expected ${expected.asset}, got ${txDetails.asset}`
    );
    return null;
  }

  const paidAmount = parseFloat(txDetails.amount);
  if (
    Number.isNaN(paidAmount) ||
    Math.abs(paidAmount - expected.amount) > AMOUNT_TOLERANCE
  ) {
    logger.warn(
      `Tx ${txHash} amount mismatch: expected ${expected.amount}, got ${txDetails.amount}`
    );
    return null;
  }

  return txDetails;
}

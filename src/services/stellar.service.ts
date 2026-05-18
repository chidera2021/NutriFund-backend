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

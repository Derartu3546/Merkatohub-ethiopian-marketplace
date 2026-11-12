import { prisma } from "../../config/prisma.js";
import { verifyChapaPayment } from "./chapa.service.js";

function toCents(value: string | number): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error("INVALID_PAYMENT_AMOUNT_FORMAT");
  return Math.round(n * 100);
}

const isSuccessfulStatus = (status: string) => status.trim().toLowerCase() === "success";

export function getSafeErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "UNKNOWN_ERROR";

  const safe = [
    "CHAPA_SECRET_KEY_MISSING",
    "INVALID_BUYER_EMAIL",
    "INVALID_TRANSACTION_REFERENCE",
    "INVALID_PAYMENT_AMOUNT",
    "UNSUPPORTED_CURRENCY",
    "CHAPA_INVALID_INITIALIZATION_RESPONSE",
    "PAYMENT_DETAILS_MISMATCH",
    "PAYMENT_NOT_FOUND",
    "PAYMENT_NOT_CANCELLABLE"
  ];

  if (safe.includes(error.message)) return error.message;
  if (/^CHAPA_(HTTP|VERIFICATION_HTTP|VERIFY_HTTP)_\d+/.test(error.message)) return error.message;
  if (error.name === "TimeoutError" || error.name === "AbortError") return "CHAPA_REQUEST_TIMEOUT";
  if (error.message === "fetch failed") return "CHAPA_NETWORK_ERROR";
  return "INTERNAL_PAYMENT_ERROR";
}

// Chapa answers 400 or 404 when it has no completed transaction for a reference.
// Other failures (network, 5xx, bad key) are real errors and must not be read as "unpaid".
async function verifyOrNull(txRef: string) {
  try {
    return await verifyChapaPayment(txRef);
  } catch (error) {
    if (error instanceof Error && /^CHAPA_VERIFICATION_HTTP_(400|404)$/.test(error.message)) return null;
    throw error;
  }
}

// The customer paid at Chapa after we had already cancelled their orders.
// We can't safely revive the orders (stock may be gone), so flag it for a manual refund.
async function flagLatePayment(paymentId: string, reference: string | null) {
  const flagged = await prisma.payment.updateMany({
    where: {
      id: paymentId,
      status: "CANCELLED",
      OR: [{ failureReason: null }, { failureReason: { not: "PAID_AFTER_CANCELLATION" } }]
    },
    data: { failureReason: "PAID_AFTER_CANCELLATION", chapaReference: reference, verifiedAt: new Date() }
  });

  if (flagged.count > 0) {
    console.error(`MANUAL REFUND NEEDED: payment ${paymentId} was paid at Chapa after its orders were cancelled.`);
  }
}

/**
 * Asks Chapa directly whether a payment succeeded. A callback, webhook or
 * browser redirect never decides payment status by itself.
 * Returns true when the payment is PAID (and every order in it is CONFIRMED).
 */
export async function reconcilePayment(paymentId: string): Promise<boolean> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, txRef: true, amount: true, currency: true, status: true }
  });

  if (!payment) throw new Error("PAYMENT_NOT_FOUND");
  if (payment.status === "PAID") return true;
  if (payment.status !== "PENDING" && payment.status !== "CANCELLED") return false;

  const verification = await verifyOrNull(payment.txRef);
  if (!verification) return false;

  const matches =
    verification.txRef === payment.txRef &&
    verification.currency.toUpperCase() === payment.currency.toUpperCase() &&
    toCents(verification.amount) === toCents(payment.amount.toString());

  if (!matches) throw new Error("PAYMENT_DETAILS_MISMATCH");
  if (!isSuccessfulStatus(verification.status)) return false;

  if (payment.status === "CANCELLED") {
    await flagLatePayment(payment.id, verification.reference);
    return false;
  }

  // Payment and every order in this checkout change together, or not at all.
  return prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: {
        status: "PAID",
        chapaReference: verification.reference,
        paidAt: new Date(),
        verifiedAt: new Date(),
        failureReason: null
      }
    });

    if (updated.count === 0) {
      const latest = await tx.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
      return latest?.status === "PAID";
    }

    await tx.order.updateMany({
      where: { paymentId: payment.id, status: "PENDING" },
      data: { status: "CONFIRMED" }
    });

    return true;
  });
}

/**
 * Cancels an unpaid payment and every unpaid order in it, and puts the stock back.
 * The first update only succeeds while the payment is still PENDING, so a payment
 * arriving at the same moment can never be cancelled by accident.
 */
export async function cancelUnpaidPayment(paymentId: string, reason: string, buyerId?: string) {
  return prisma.$transaction(
    async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, ...(buyerId ? { buyerId } : {}) },
        include: { orders: { include: { items: true } } }
      });

      if (!payment) throw new Error("PAYMENT_NOT_FOUND");

      const flipped = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "CANCELLED", failureReason: reason }
      });

      if (flipped.count !== 1) throw new Error("PAYMENT_NOT_CANCELLABLE");

      let cancelledOrders = 0;

      for (const order of payment.orders) {
        const moved = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING" },
          data: { status: "CANCELLED" }
        });

        if (moved.count !== 1) continue;
        cancelledOrders++;

        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQuantity: { increment: item.quantity } }
          });
        }
      }

      return { cancelledOrders };
    },
    { maxWait: 10000, timeout: 20000 }
  );
}
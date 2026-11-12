import { prisma } from "../config/prisma.js";
import { cancelUnpaidPayment, reconcilePayment } from "../modules/payments/payment.services.js";

const TTL_MS = Number(process.env.UNPAID_ORDER_TTL_MINUTES ?? 30) * 60 * 1000;
const INTERVAL_MS = Number(process.env.EXPIRY_JOB_INTERVAL_MINUTES ?? 5) * 60 * 1000;

let running = false;

export async function expireUnpaidPayments(): Promise<void> {
  if (running) return; // never let two runs overlap
  running = true;

  try {
    const cutoff = new Date(Date.now() - TTL_MS);

    const stale = await prisma.payment.findMany({
      where: { status: "PENDING", createdAt: { lt: cutoff } },
      select: { id: true, checkoutUrl: true },
      orderBy: { createdAt: "asc" },
      take: 50
    });

    for (const payment of stale) {
      try {
        if (payment.checkoutUrl && (await reconcilePayment(payment.id))) continue;

        await cancelUnpaidPayment(payment.id, "EXPIRED");
        console.log(`Expired unpaid payment ${payment.id}`);
      } catch (error) {

        console.error(`Could not expire payment ${payment.id}:`, error instanceof Error ? error.message : error);
      }
    }
  } finally {
    running = false;
  }
}

export function startExpiryJob(): void {
  const run = () => void expireUnpaidPayments().catch((e) => console.error("Expiry job failed:", e));
  run();
  setInterval(run, INTERVAL_MS).unref();
}
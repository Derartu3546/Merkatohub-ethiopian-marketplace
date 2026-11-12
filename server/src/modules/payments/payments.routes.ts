import { createHash } from "node:crypto";
import { Router, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../../config/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { initializeChapaPayment, verifyChapaWebhookSignature } from "./chapa.service.js";
import { getSafeErrorMessage, reconcilePayment } from "./payment.services.js";

const router = Router();

type RawBodyRequest = Request & { rawBody?: Buffer };

function getUserId(res: Response): string | null {
  const auth = res.locals.auth as { user?: { id?: string } } | undefined;
  return auth?.user?.id ?? null;
}

// The callback and webhook are public, and each call asks Chapa to verify, so keep them from being hammered.
const callbackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "TOO_MANY_REQUESTS" }
});

/**
 * POST /api/payments/:paymentId/initialize
 * paymentId is the Payment.id from your database (one payment covers a whole checkout).
 */
router.post(
  "/:paymentId/initialize",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const paymentId = req.params.paymentId;

    if (typeof paymentId !== "string") {
      res.status(400).json({ error: "INVALID_PAYMENT_ID" });
      return;
    }

    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, buyerId: userId },
      include: {
        buyer: { select: { email: true } },
        orders: { select: { shippingName: true }, orderBy: { createdAt: "asc" }, take: 1 }
      }
    });

    if (!payment) {
      res.status(404).json({ error: "PAYMENT_NOT_FOUND" });
      return;
    }

    if (payment.status !== "PENDING") {
      res.status(409).json({ error: "PAYMENT_NOT_PENDING" });
      return;
    }

    if (payment.currency !== "ETB") {
      res.status(400).json({ error: "UNSUPPORTED_CURRENCY" });
      return;
    }

    // A checkout that was already started keeps its link. Chapa rejects a second
    // initialization with the same reference, so a double click reuses the first one.
    if (payment.checkoutUrl) {
      res.status(200).json({
        message: "PAYMENT_ALREADY_INITIALIZED",
        paymentId: payment.id,
        txRef: payment.txRef,
        checkoutUrl: payment.checkoutUrl
      });
      return;
    }

    const callbackUrl = process.env.CHAPA_CALLBACK_URL;
    const returnUrl = process.env.CHAPA_RETURN_URL;

    if (!callbackUrl || !returnUrl) {
      res.status(500).json({ error: "CHAPA_URLS_NOT_CONFIGURED" });
      return;
    }

    try {
      const nameParts = (payment.orders[0]?.shippingName ?? "").trim().split(/\s+/);
      const firstName = nameParts[0] || "Customer";
      const lastName = nameParts.slice(1).join(" ") || "Customer";

      const result = await initializeChapaPayment({
        amount: payment.amount.toString(),
        currency: payment.currency,
        email: payment.buyer.email,
        firstName,
        lastName,
        txRef: payment.txRef,
        callbackUrl,
        returnUrl
      });

      await prisma.payment.update({
        where: { id: payment.id },
        data: { checkoutUrl: result.checkoutUrl, chapaReference: result.reference }
      });

      res.status(200).json({
        message: "PAYMENT_INITIALIZED",
        paymentId: payment.id,
        txRef: payment.txRef,
        checkoutUrl: result.checkoutUrl
      });
    } catch (error) {
      const diagnostic = getSafeErrorMessage(error);
      console.error("Chapa payment initialization failed:", { paymentId: payment.id, diagnostic });
      res.status(502).json({ error: "CHAPA_INITIALIZATION_FAILED", message: diagnostic });
    }
  })
);

/**
 * POST /api/payments/:paymentId/verify
 * The frontend calls this after the customer returns from Chapa.
 */
router.post(
  "/:paymentId/verify",
  requireAuth,
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const paymentId = req.params.paymentId;

    if (typeof paymentId !== "string") {
      res.status(400).json({ error: "INVALID_PAYMENT_ID" });
      return;
    }

    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, buyerId: userId },
      select: { id: true }
    });

    if (!payment) {
      res.status(404).json({ error: "PAYMENT_NOT_FOUND" });
      return;
    }

    try {
      await reconcilePayment(payment.id);

      const latest = await prisma.payment.findUnique({
        where: { id: payment.id },
        select: { status: true }
      });

      res.status(200).json({ paymentId: payment.id, status: latest?.status ?? "PENDING" });
    } catch (error) {
      const diagnostic = getSafeErrorMessage(error);
      console.error("Payment verification failed:", { paymentId: payment.id, diagnostic });

      if (diagnostic === "PAYMENT_DETAILS_MISMATCH") {
        res.status(409).json({ error: "PAYMENT_DETAILS_MISMATCH" });
        return;
      }

      res.status(502).json({ error: "PAYMENT_VERIFICATION_FAILED", message: diagnostic });
    }
  })
);

/**
 * GET or POST /api/payments/chapa/callback
 * Chapa calls the callback URL with a GET request and the reference in the query string
 * (trx_ref). POST is accepted too. The reference is never trusted: we verify with Chapa.
 */
function readTxRef(req: Request): string | null {
  const pick = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : null);
  return (
    pick(req.query.trx_ref) ??
    pick(req.query.tx_ref) ??
    pick(req.body?.trx_ref) ??
    pick(req.body?.tx_ref)
  );
}

const handleCallback = asyncHandler(async (req, res) => {
  const txRef = readTxRef(req);

  if (!txRef) {
    res.status(400).json({ error: "MISSING_TRANSACTION_REFERENCE" });
    return;
  }

  const payment = await prisma.payment.findUnique({
    where: { txRef },
    select: { id: true }
  });

  if (!payment) {
    res.status(404).json({ error: "PAYMENT_NOT_FOUND" });
    return;
  }

  try {
    await reconcilePayment(payment.id);

    const latest = await prisma.payment.findUnique({
      where: { id: payment.id },
      select: { status: true }
    });

    res.status(200).json({ received: true, status: latest?.status ?? "PENDING" });
  } catch (error) {
    console.error("Chapa callback verification failed:", {
      paymentId: payment.id,
      diagnostic: getSafeErrorMessage(error)
    });
    res.status(502).json({ error: "PAYMENT_VERIFICATION_FAILED" });
  }
});

router.get("/chapa/callback", callbackLimiter, handleCallback);
router.post("/chapa/callback", callbackLimiter, handleCallback);

/**
 * POST /api/payments/chapa/webhook
 * Signed by Chapa. Still verified against Chapa before the payment is marked paid.
 */
router.post(
  "/chapa/webhook",
  asyncHandler(async (req, res) => {
    const rawBody = (req as RawBodyRequest).rawBody;

    const signatures = [req.header("x-chapa-signature"), req.header("chapa-signature")];

    const validSignature =
      rawBody && signatures.some((signature) => verifyChapaWebhookSignature(rawBody, signature));

    if (!validSignature || !rawBody) {
      res.status(401).json({ error: "INVALID_WEBHOOK_SIGNATURE" });
      return;
    }

    const bodyHash = createHash("sha256").update(rawBody).digest("hex");

    let event: { trx_ref?: string; tx_ref?: string; reference?: string; status?: string };

    try {
      event = JSON.parse(rawBody.toString("utf8")) as typeof event;
    } catch {
      res.status(400).json({ error: "INVALID_WEBHOOK_BODY" });
      return;
    }

    const txRef = event.trx_ref ?? event.tx_ref;

    if (!txRef) {
      res.status(400).json({ error: "MISSING_TRANSACTION_REFERENCE" });
      return;
    }

    const existing = await prisma.chapaWebhookReceipt.findUnique({ where: { bodyHash } });

    if (existing?.processedAt) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    const payment = await prisma.payment.findUnique({ where: { txRef }, select: { id: true } });

    if (!payment) {
      res.status(404).json({ error: "PAYMENT_NOT_FOUND" });
      return;
    }

    try {
      await reconcilePayment(payment.id);

      await prisma.chapaWebhookReceipt.upsert({
        where: { bodyHash },
        create: { bodyHash, processedAt: new Date() },
        update: { processedAt: new Date() }
      });

      res.status(200).json({ received: true });
    } catch (error) {
      console.error("Chapa webhook processing failed:", {
        paymentId: payment.id,
        diagnostic: getSafeErrorMessage(error)
      });
      res.status(502).json({ error: "WEBHOOK_PROCESSING_FAILED" });
    }
  })
);

export default router;
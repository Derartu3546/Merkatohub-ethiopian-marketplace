import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";

const router = Router();

router.use(requireAuth, requireRole("SELLER"));

const NEXT = {
  CONFIRMED: "PROCESSING",
  PROCESSING: "SHIPPED",
  SHIPPED: "DELIVERED"
} as const;

const statusSchema = z.object({
  status: z.enum(["PROCESSING", "SHIPPED", "DELIVERED"])
});

async function getApprovedSellerId(userId: string): Promise<string | null> {
  const seller = await prisma.sellerProfile.findFirst({
    where: { userId, status: "APPROVED", user: { is: { isActive: true } } },
    select: { id: true }
  });
  return seller?.id ?? null;
}

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const auth = res.locals.auth as { user: { id: string } };
    const sellerId = await getApprovedSellerId(auth.user.id);

    if (!sellerId) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const orders = await prisma.order.findMany({
      where: {
        sellerProfileId: sellerId,
        status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] }
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    res.json({ orders });
  })
);

router.patch(
  "/:orderId/status",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.orderId);
    const parsed = statusSchema.safeParse(req.body);

    if (!id.success) {
      res.status(400).json({ error: "INVALID_ORDER_ID" });
      return;
    }

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const auth = res.locals.auth as { user: { id: string } };
    const sellerId = await getApprovedSellerId(auth.user.id);

    if (!sellerId) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: { id: id.data, sellerProfileId: sellerId },
      select: { id: true, status: true }
    });

    if (!order) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }

    if (NEXT[order.status as keyof typeof NEXT] !== parsed.data.status) {
      res.status(409).json({ error: "INVALID_STATUS_TRANSITION" });
      return;
    }

    const updated = await prisma.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: parsed.data.status }
    });

    if (updated.count !== 1) {
      res.status(409).json({ error: "INVALID_STATUS_TRANSITION" });
      return;
    }

    res.json({ message: "ORDER_STATUS_UPDATED", status: parsed.data.status });
  })
);

export default router;
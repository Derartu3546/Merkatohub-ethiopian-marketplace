import { randomUUID } from "node:crypto";
import { Router, type Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { cancelUnpaidPayment } from "./payments/payment.services.js"

const router = Router();

router.use(requireAuth);

function getUserId(res: Response): string | null {
  const auth = res.locals.auth as { user?: { id?: string } } | undefined;
  return auth?.user?.id ?? null;
}

function getRouteParam(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value : null;
}

const checkoutSchema = z.object({
  shippingName: z.string().trim().min(2).max(200),
  shippingPhone: z.string().trim().min(7).max(30),
  shippingAddress: z.string().trim().min(5).max(2000),
  notes: z.string().trim().max(2000).optional()
});

function toCents(value: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) throw new Error("INVALID_PRODUCT_PRICE");
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

function money(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

function orderNumber(): string {
  return `MH-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

const paymentSelect = {
  id: true,
  status: true,
  amount: true,
  currency: true,
  txRef: true,
  _count: { select: { orders: true } }
} as const;

router.post(
  "/checkout",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const parsed = checkoutSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
      return;
    }

    const { shippingName, shippingPhone, shippingAddress, notes } = parsed.data;

    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const cart = await tx.cart.findUnique({
            where: { userId },
            include: {
              items: {
                include: {
                  product: { include: { seller: { select: { id: true, status: true } } } }
                }
              }
            }
          });

          if (!cart || cart.items.length === 0) throw new Error("CART_EMPTY");

          for (const item of cart.items) {
            if (item.product.status !== "ACTIVE" || item.product.seller.status !== "APPROVED") {
              throw new Error("PRODUCT_NOT_AVAILABLE");
            }
            if (item.quantity < 1 || item.quantity > item.product.stockQuantity) {
              throw new Error("INSUFFICIENT_STOCK");
            }
            if (item.product.currency !== "ETB") throw new Error("UNSUPPORTED_CURRENCY");
          }

          // A multi-seller cart becomes one order per seller.
          const groups = new Map<string, typeof cart.items>();

          for (const item of cart.items) {
            const group = groups.get(item.product.seller.id) ?? [];
            group.push(item);
            groups.set(item.product.seller.id, group);
          }

          const createdOrders = [];
          let grandTotalCents = 0;

          for (const [sellerProfileId, items] of groups) {
            let subtotalCents = 0;

            for (const item of items) {
              const changed = await tx.product.updateMany({
                where: {
                  id: item.productId,
                  status: "ACTIVE",
                  sellerProfileId,
                  stockQuantity: { gte: item.quantity },
                  seller: { status: "APPROVED" }
                },
                data: { stockQuantity: { decrement: item.quantity } }
              });

              if (changed.count !== 1) throw new Error("INSUFFICIENT_STOCK");

              subtotalCents += toCents(item.product.price.toString()) * item.quantity;
            }

            grandTotalCents += subtotalCents;
            const total = money(subtotalCents);

            const order = await tx.order.create({
              data: {
                orderNumber: orderNumber(),
                buyerId: userId,
                sellerProfileId,
                status: "PENDING",
                currency: "ETB",
                subtotal: total,
                shippingFee: "0.00",
                totalAmount: total,
                shippingName,
                shippingPhone,
                shippingAddress,
                notes,
                items: {
                  create: items.map((item) => {
                    const unitCents = toCents(item.product.price.toString());
                    return {
                      productId: item.productId,
                      productName: item.product.name,
                      unitPrice: money(unitCents),
                      quantity: item.quantity,
                      lineTotal: money(unitCents * item.quantity)
                    };
                  })
                }
              },
              include: { items: true, seller: { select: { id: true, storeName: true } } }
            });

            createdOrders.push(order);
          }
          const payment = await tx.payment.create({
            data: {
              buyerId: userId,
              provider: "CHAPA",
              status: "PENDING",
              amount: money(grandTotalCents),
              currency: "ETB",
              txRef: `mh-${randomUUID().replaceAll("-", "")}`
            },
            select: { id: true, status: true, amount: true, currency: true }
          });

          await tx.order.updateMany({
            where: { id: { in: createdOrders.map((o) => o.id) } },
            data: { paymentId: payment.id }
          });

          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

          return {
            orders: createdOrders.map((o) => ({ ...o, paymentId: payment.id })),
            payment
          };
        },
        { maxWait: 10000, timeout: 20000 }
      );

      res.status(201).json({
        message: "ORDERS_CREATED_PAYMENT_PENDING",
        orders: result.orders,
        payment: result.payment
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (message === "CART_EMPTY") {
        res.status(400).json({ error: message });
        return;
      }

      if (
        message === "PRODUCT_NOT_AVAILABLE" ||
        message === "UNSUPPORTED_CURRENCY" ||
        message === "INSUFFICIENT_STOCK" ||
        message === "INVALID_PRODUCT_PRICE"
      ) {
        res.status(409).json({ error: message });
        return;
      }

      throw error;
    }
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit ?? "10"), 10) || 10));

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { buyerId: userId },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          items: true,
          seller: { select: { id: true, storeName: true } },
          payment: { select: paymentSelect }
        }
      }),
      prisma.order.count({ where: { buyerId: userId } })
    ]);

    res.json({
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  })
);

router.get(
  "/:orderId",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const orderId = getRouteParam(req.params.orderId);

    if (!orderId) {
      res.status(400).json({ error: "INVALID_ORDER_ID" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, buyerId: userId },
      include: {
        items: true,
        seller: { select: { id: true, storeName: true } },
        payment: { select: paymentSelect }
      }
    });

    if (!order) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }

    res.json({ order });
  })
);
router.post(
  "/:orderId/cancel",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const orderId = getRouteParam(req.params.orderId);

    if (!orderId) {
      res.status(400).json({ error: "INVALID_ORDER_ID" });
      return;
    }

    const order = await prisma.order.findFirst({
      where: { id: orderId, buyerId: userId },
      select: { id: true, status: true, paymentId: true }
    });

    if (!order) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }

    if (order.status !== "PENDING" || !order.paymentId) {
      res.status(409).json({ error: "ORDER_NOT_CANCELLABLE" });
      return;
    }

    try {
      const { cancelledOrders } = await cancelUnpaidPayment(order.paymentId, "CANCELLED_BY_BUYER", userId);
      res.json({ message: "CHECKOUT_CANCELLED", cancelledOrders });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (message === "PAYMENT_NOT_CANCELLABLE") {
        res.status(409).json({ error: message });
        return;
      }
      if (message === "PAYMENT_NOT_FOUND") {
        res.status(404).json({ error: message });
        return;
      }

      throw error;
    }
  })
);

export default router;
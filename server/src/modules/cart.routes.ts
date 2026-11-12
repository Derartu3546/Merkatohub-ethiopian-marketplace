import { Router, type Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";

const router = Router();

router.use(requireAuth);

// Extract the authenticated user's ID from the auth middleware.
function getUserId(res: Response): string | null {
  const auth = res.locals.auth as
    | { userId?: string; id?: string; user?: { id?: string } }
    | undefined;

  return auth?.userId ?? auth?.user?.id ?? null;
}

function getRouteParam(
  value: string | string[] | undefined,
): string | null {
  return typeof value === "string" ? value : null;
}

const addItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(100),
});

const quantitySchema = z.object({
  quantity: z.number().int().min(1).max(100),
});

function toCents(value: string): number {
  const normalized = value.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);

  if (!match) {
    throw new Error(`Invalid monetary value: ${normalized}`);
  }

  return (
    Number(match[1]) * 100 +
    Number((match[2] ?? "").padEnd(2, "0"))
  );
}

function fromCents(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

async function getOrCreateCart(userId: string) {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

async function getCartResponse(userId: string) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          product: {
            include: {
              seller: {
                select: {
                  id: true,
                  storeName: true,
                  status: true,
                },
              },
              category: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
              images: {
                orderBy: { position: "asc" },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!cart) {
    return {
      id: null,
      items: [],
      itemCount: 0,
      subtotal: "0.00",
      currency: "ETB",
    };
  }

  let subtotalCents = 0;
  let itemCount = 0;

  const items = cart.items.map((item) => {
    const priceCents = toCents(item.product.price.toString());
    const lineTotalCents = priceCents * item.quantity;

    subtotalCents += lineTotalCents;
    itemCount += item.quantity;

    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        price: item.product.price.toString(),
        currency: item.product.currency,
        stockQuantity: item.product.stockQuantity,
        status: item.product.status,
        seller: item.product.seller,
        category: item.product.category,
        images: item.product.images,
      },
      lineTotal: fromCents(lineTotalCents),
      available:
        item.product.status === "ACTIVE" &&
        item.product.seller.status === "APPROVED" &&
        item.product.stockQuantity >= item.quantity,
    };
  });

  return {
    id: cart.id,
    items,
    itemCount,
    subtotal: fromCents(subtotalCents),
    currency: "ETB",
    updatedAt: cart.updatedAt,
  };
}
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    await getOrCreateCart(userId);

    res.json({
      cart: await getCartResponse(userId),
    });
  }),
);

router.post(
  "/items",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const parsed = addItemSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten(),
      });
      return;
    }

    const { productId, quantity } = parsed.data;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        seller: {
          select: { status: true },
        },
      },
    });

    if (
      !product ||
      product.status !== "ACTIVE" ||
      product.seller.status !== "APPROVED"
    ) {
      res.status(404).json({ error: "PRODUCT_NOT_AVAILABLE" });
      return;
    }

    if (product.stockQuantity < quantity) {
      res.status(409).json({ error: "INSUFFICIENT_STOCK" });
      return;
    }

    const cart = await getOrCreateCart(userId);

    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    const newQuantity = (existing?.quantity ?? 0) + quantity;

    if (newQuantity > 100) {
      res.status(400).json({ error: "QUANTITY_LIMIT_EXCEEDED" });
      return;
    }

    if (newQuantity > product.stockQuantity) {
      res.status(409).json({ error: "INSUFFICIENT_STOCK" });
      return;
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      create: {
        cartId: cart.id,
        productId,
        quantity,
      },
      update: {
        quantity: newQuantity,
      },
    });

    res.status(existing ? 200 : 201).json({
      message: "CART_ITEM_SAVED",
      cart: await getCartResponse(userId),
    });
  }),
);

router.patch(
  "/items/:itemId",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const itemId = getRouteParam(req.params.itemId);

    if (!itemId) {
      res.status(400).json({ error: "INVALID_CART_ITEM_ID" });
      return;
    }

    const parsed = quantitySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten(),
      });
      return;
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      res.status(404).json({ error: "CART_NOT_FOUND" });
      return;
    }

    // Explicitly include product and seller so their fields are typed.
    const item = await prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cartId: cart.id,
      },
      include: {
        product: {
          include: {
            seller: {
              select: { status: true },
            },
          },
        },
      },
    });

    if (!item) {
      res.status(404).json({ error: "CART_ITEM_NOT_FOUND" });
      return;
    }

    if (
      item.product.status !== "ACTIVE" ||
      item.product.seller.status !== "APPROVED"
    ) {
      res.status(409).json({ error: "PRODUCT_NOT_AVAILABLE" });
      return;
    }

    if (parsed.data.quantity > item.product.stockQuantity) {
      res.status(409).json({ error: "INSUFFICIENT_STOCK" });
      return;
    }

    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: parsed.data.quantity },
    });

    res.json({
      message: "CART_ITEM_UPDATED",
      cart: await getCartResponse(userId),
    });
  }),
);
router.delete(
  "/items/:itemId",
  asyncHandler(async (req, res) => {
    const userId = getUserId(res);

    if (!userId) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const itemId = getRouteParam(req.params.itemId);

    if (!itemId) {
      res.status(400).json({ error: "INVALID_CART_ITEM_ID" });
      return;
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      res.status(404).json({ error: "CART_NOT_FOUND" });
      return;
    }

    const item = await prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cartId: cart.id,
      },
      select: { id: true },
    });

    if (!item) {
      res.status(404).json({ error: "CART_ITEM_NOT_FOUND" });
      return;
    }

    await prisma.cartItem.delete({
      where: { id: item.id },
    });

    res.json({
      message: "CART_ITEM_REMOVED",
      cart: await getCartResponse(userId),
    });
  }),
);

export default router;

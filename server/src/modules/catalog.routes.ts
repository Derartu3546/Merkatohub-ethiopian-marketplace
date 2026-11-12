import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";

const router = Router();

router.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" }
    });

    res.json({ categories });
  })
);

router.get(
  "/products",
  asyncHandler(async (req, res) => {
    const querySchema = z.object({
      search: z.string().trim().max(100).optional(),
      categoryId: z.string().uuid().optional(),
      page: z.coerce.number().int().min(1).max(100000).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(20)
    });

    const parsed = querySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        error: "INVALID_QUERY",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const { search, categoryId, page, limit } = parsed.data;

    const where = {
      status: "ACTIVE" as const,
      seller: {
        is: { status: "APPROVED" as const }
      },
      ...(categoryId ? { categoryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              {
                description: {
                  contains: search,
                  mode: "insensitive" as const
                }
              }
            ]
          }
        : {})
    };

  const [products, total] = await Promise.all([
     prisma.product.findMany({
     where,
     include: {
      category: { select: { id: true, name: true, slug: true } },
      seller: { select: { storeName: true, storeSlug: true } },
      images: { orderBy: { position: "asc" } }
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit
  }),
     prisma.product.count({ where })
]);
    res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  })
);

router.get(
  "/products/:productId",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.productId);

    if (!id.success) {
      res.status(400).json({ error: "INVALID_PRODUCT_ID" });
      return;
    }

    const product = await prisma.product.findFirst({
      where: {
        id: id.data,
        status: "ACTIVE",
        seller: { is: { status: "APPROVED" } }
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true }
        },
        seller: {
          select: { storeName: true, storeSlug: true }
        },
        images: {
          orderBy: { position: "asc" }
        }
      }
    });

    if (!product) {
      res.status(404).json({ error: "PRODUCT_NOT_FOUND" });
      return;
    }

    res.json({ product });
  })
);

export default router;
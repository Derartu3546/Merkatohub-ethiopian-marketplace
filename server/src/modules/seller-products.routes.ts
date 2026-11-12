import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { slugify } from "../utils/slugify.js";

const router = Router();

const imageSchema = z
  .string()
  .url()
  .refine((value) => new URL(value).protocol === "https:", {
    message: "Product image URLs must use HTTPS"
  });

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().min(1).max(5000),
  price: z
    .string()
    .regex(/^\d{1,10}(\.\d{1,2})?$/, "Use a positive price with at most 2 decimal places")
    .refine((value) => Number(value) > 0, "Price must be greater than zero"),
  categoryId: z.string().uuid(),
  stockQuantity: z.number().int().min(0).max(1000000),
  images: z.array(imageSchema).max(8).default([])
});

const updateProductSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().min(1).max(5000).optional(),
    price: createProductSchema.shape.price.optional(),
    categoryId: z.string().uuid().optional(),
    stockQuantity: z.number().int().min(0).max(1000000).optional(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
    images: z.array(imageSchema).max(8).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be supplied"
  });

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

async function getApprovedSeller(userId: string) {
  return prisma.sellerProfile.findFirst({
    where: {
      userId,
      status: "APPROVED",
      user: { is: { isActive: true } }
    },
    select: { id: true }
  });
}

router.use(requireAuth, requireRole("SELLER"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const auth = res.locals.auth as {
      user: { id: string };
    };

    const seller = await getApprovedSeller(auth.user.id);

    if (!seller) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const products = await prisma.product.findMany({
      where: { sellerProfileId: seller.id },
      include: {
        category: true,
        images: { orderBy: { position: "asc" } }
      },
      orderBy: { createdAt: "desc" }
    });

    res.json({ products });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = createProductSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const auth = res.locals.auth as {
      user: { id: string };
    };

    const seller = await getApprovedSeller(auth.user.id);

    if (!seller) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId }
    });

    if (!category) {
      res.status(400).json({ error: "CATEGORY_NOT_FOUND" });
      return;
    }

    const slug = slugify(parsed.data.name);

    if (!slug) {
      res.status(400).json({ error: "INVALID_PRODUCT_NAME" });
      return;
    }

    try {
      const product = await prisma.product.create({
        data: {
          sellerProfileId: seller.id,
          categoryId: parsed.data.categoryId,
          name: parsed.data.name,
          slug,
          description: parsed.data.description,
          price: parsed.data.price,
          stockQuantity: parsed.data.stockQuantity,
          status: "DRAFT",
          images: {
            create: parsed.data.images.map((imageUrl, position) => ({
              imageUrl,
              position
            }))
          }
        },
        include: {
          category: true,
          images: { orderBy: { position: "asc" } }
        }
      });

      res.status(201).json({ product });
    } catch (error) {
      if (isUniqueConflict(error)) {
        res.status(409).json({
          error: "PRODUCT_SLUG_ALREADY_EXISTS_FOR_THIS_STORE"
        });
        return;
      }

      throw error;
    }
  })
);

router.patch(
  "/:productId",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.productId);
    const parsed = updateProductSchema.safeParse(req.body);

    if (!id.success) {
      res.status(400).json({ error: "INVALID_PRODUCT_ID" });
      return;
    }

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const auth = res.locals.auth as {
      user: { id: string };
    };

    const seller = await getApprovedSeller(auth.user.id);

    if (!seller) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const existing = await prisma.product.findFirst({
      where: {
        id: id.data,
        sellerProfileId: seller.id
      }
    });

    if (!existing) {
      res.status(404).json({ error: "PRODUCT_NOT_FOUND" });
      return;
    }

    const input = parsed.data;

    if (input.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: input.categoryId }
      });

      if (!category) {
        res.status(400).json({ error: "CATEGORY_NOT_FOUND" });
        return;
      }
    }

    const newSlug = input.name ? slugify(input.name) : undefined;

    if (newSlug === "") {
      res.status(400).json({ error: "INVALID_PRODUCT_NAME" });
      return;
    }

    try {
      const product = await prisma.product.update({
        where: { id: existing.id },
        data: {
          ...(input.name !== undefined ? { name: input.name, slug: newSlug } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.price !== undefined ? { price: input.price } : {}),
          ...(input.categoryId !== undefined
            ? { categoryId: input.categoryId }
            : {}),
          ...(input.stockQuantity !== undefined
            ? { stockQuantity: input.stockQuantity }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.images !== undefined
            ? {
                images: {
                  deleteMany: {},
                  create: input.images.map((imageUrl, position) => ({
                    imageUrl,
                    position
                  }))
                }
              }
            : {})
        },
        include: {
          category: true,
          images: { orderBy: { position: "asc" } }
        }
      });

      res.json({ product });
    } catch (error) {
      if (isUniqueConflict(error)) {
        res.status(409).json({
          error: "PRODUCT_SLUG_ALREADY_EXISTS_FOR_THIS_STORE"
        });
        return;
      }

      throw error;
    }
  })
);

router.delete(
  "/:productId",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.productId);

    if (!id.success) {
      res.status(400).json({ error: "INVALID_PRODUCT_ID" });
      return;
    }

    const auth = res.locals.auth as {
      user: { id: string };
    };

    const seller = await getApprovedSeller(auth.user.id);

    if (!seller) {
      res.status(403).json({ error: "APPROVED_SELLER_REQUIRED" });
      return;
    }

    const result = await prisma.product.updateMany({
      where: {
        id: id.data,
        sellerProfileId: seller.id
      },
      data: { status: "ARCHIVED" }
    });

    if (result.count === 0) {
      res.status(404).json({ error: "PRODUCT_NOT_FOUND" });
      return;
    }

    res.json({ message: "Product archived successfully" });
  })
);

export default router;
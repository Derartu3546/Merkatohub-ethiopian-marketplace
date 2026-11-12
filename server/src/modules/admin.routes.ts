import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { slugify } from "../utils/slugify.js";

const router = Router();

router.use(requireAuth, requireRole("ADMIN"));

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100)
});

const rejectSchema = z.object({
  reason: z.string().trim().max(1000).optional()
});

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

router.get(
  "/sellers",
  asyncHandler(async (req, res) => {
    const statusSchema = z.enum([
      "PENDING",
      "APPROVED",
      "REJECTED",
      "SUSPENDED"
    ]);

    const parsed = statusSchema.safeParse(req.query.status ?? "PENDING");

    if (!parsed.success) {
      res.status(400).json({
        error: "INVALID_SELLER_STATUS"
      });
      return;
    }

    const sellers = await prisma.sellerProfile.findMany({
      where: { status: parsed.data },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true
          }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    res.json({ sellers });
  })
);

router.patch(
  "/sellers/:sellerId/approve",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.sellerId);

    if (!id.success) {
      res.status(400).json({ error: "INVALID_SELLER_ID" });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const seller = await tx.sellerProfile.findUnique({
        where: { id: id.data }
      });

      if (!seller) {
        return { error: "SELLER_NOT_FOUND" as const };
      }

      if (seller.status !== "PENDING") {
        return {
          error: "SELLER_APPLICATION_NOT_PENDING" as const,
          status: seller.status
        };
      }

      await tx.sellerProfile.update({
        where: { id: seller.id },
        data: {
          status: "APPROVED",
          approvedAt: new Date(),
          rejectionReason: null
        }
      });

      await tx.user.update({
        where: { id: seller.userId },
        data: { role: "SELLER" }
      });

      return {
        sellerId: seller.id,
        userId: seller.userId,
        status: "APPROVED" as const
      };
    });

    if ("error" in result) {
      res.status(result.error === "SELLER_NOT_FOUND" ? 404 : 409).json(result);
      return;
    }

    res.json({
      message: "Seller approved successfully",
      seller: result
    });
  })
);

router.patch(
  "/sellers/:sellerId/reject",
  asyncHandler(async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.sellerId);
    const parsed = rejectSchema.safeParse(req.body ?? {});

    if (!id.success) {
      res.status(400).json({ error: "INVALID_SELLER_ID" });
      return;
    }

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const seller = await tx.sellerProfile.findUnique({
        where: { id: id.data }
      });

      if (!seller) {
        return { error: "SELLER_NOT_FOUND" as const };
      }

      if (seller.status !== "PENDING") {
        return {
          error: "SELLER_APPLICATION_NOT_PENDING" as const,
          status: seller.status
        };
      }

      await tx.sellerProfile.update({
        where: { id: seller.id },
        data: {
          status: "REJECTED",
          rejectionReason: parsed.data.reason ?? "Application rejected"
        }
      });

      // The applicant remains a customer and can submit a new application.
      await tx.user.update({
        where: { id: seller.userId },
        data: { role: "CUSTOMER" }
      });

      return {
        sellerId: seller.id,
        status: "REJECTED" as const
      };
    });

    if ("error" in result) {
      res.status(result.error === "SELLER_NOT_FOUND" ? 404 : 409).json(result);
      return;
    }

    res.json({
      message: "Seller application rejected",
      seller: result
    });
  })
);

router.post(
  "/categories",
  asyncHandler(async (req, res) => {
    const parsed = categorySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const slug = slugify(parsed.data.name);

    if (!slug) {
      res.status(400).json({ error: "INVALID_CATEGORY_NAME" });
      return;
    }

    try {
      const category = await prisma.category.create({
        data: {
          name: parsed.data.name,
          slug
        }
      });

      res.status(201).json({ category });
    } catch (error) {
      if (isUniqueConflict(error)) {
        res.status(409).json({
          error: "CATEGORY_NAME_OR_SLUG_ALREADY_EXISTS"
        });
        return;
      }

      throw error;
    }
  })
);

export default router;
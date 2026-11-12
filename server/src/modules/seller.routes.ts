import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { slugify } from "../utils/slugify.js";

const router = Router();

const applicationSchema = z.object({
  storeName: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional()
});

function isUniqueConflict(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

router.post(
  "/apply",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = applicationSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const auth = res.locals.auth as {
      user: { id: string; role: string };
    };

    if (auth.user.role !== "CUSTOMER") {
      res.status(403).json({
        error: "ONLY_CUSTOMERS_CAN_APPLY"
      });
      return;
    }

    const existing = await prisma.sellerProfile.findUnique({
      where: { userId: auth.user.id }
    });

    if (existing && existing.status !== "REJECTED") {
      res.status(409).json({
        error: "SELLER_APPLICATION_ALREADY_EXISTS",
        status: existing.status
      });
      return;
    }

    const storeSlug = slugify(parsed.data.storeName);

    if (!storeSlug) {
      res.status(400).json({ error: "INVALID_STORE_NAME" });
      return;
    }

    try {
      const seller = existing
        ? await prisma.sellerProfile.update({
            where: { id: existing.id },
            data: {
              storeName: parsed.data.storeName,
              storeSlug,
              description: parsed.data.description,
              status: "PENDING",
              rejectionReason: null,
              approvedAt: null
            }
          })
        : await prisma.sellerProfile.create({
            data: {
              userId: auth.user.id,
              storeName: parsed.data.storeName,
              storeSlug,
              description: parsed.data.description,
              status: "PENDING"
            }
          });

      res.status(existing ? 200 : 201).json({
        message: "Seller application submitted for review",
        seller
      });
    } catch (error) {
      if (isUniqueConflict(error)) {
        res.status(409).json({
          error: "STORE_NAME_OR_SLUG_ALREADY_EXISTS"
        });
        return;
      }

      throw error;
    }
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const auth = res.locals.auth as {
      user: { id: string };
    };

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: auth.user.id }
    });

    if (!seller) {
      res.status(404).json({ error: "SELLER_PROFILE_NOT_FOUND" });
      return;
    }

    res.json({ seller });
  })
);

export default router;
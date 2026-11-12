import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { sendPasswordResetEmail } from "../../services/email.service.js";
import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import {
  SESSION_COOKIE,
  clearSessionCookie,
  createSession,
  hashSessionToken
} from "./session.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "TOO_MANY_AUTH_REQUESTS" }
});

const RESET_TTL_MS = 10 * 60 * 1000;
const MAX_RESET_ATTEMPTS = 5;

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "TOO_MANY_AUTH_REQUESTS" }
});

const emailField = z.string().trim().email().max(255).transform((v) => v.toLowerCase());
const forgotSchema = z.object({ email: emailField });
const resetSchema = z.object({
  email: emailField,
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(8).max(128)
});

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} '.-]*$/u;

const nameField = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(NAME_RE, "Names can only contain letters, spaces, apostrophes and hyphens");

const registerSchema = z.object({
  email: z.string().trim().email().max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
  firstName: nameField,
  lastName: nameField
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255).transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128)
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
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const { email, password, firstName, lastName } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          // New accounts are always customers. Never trust a client-supplied role.
          role: "CUSTOMER",
          cart: { create: {} }
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          createdAt: true
        }
      });

      await createSession(user.id, res);

      res.status(201).json({ user });
    } catch (error) {
      if (isUniqueConflict(error)) {
        res.status(409).json({ error: "EMAIL_ALREADY_REGISTERED" });
        return;
      }

      throw error;
    }
  })
);

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email }
    });

    if (!user) {
      res.status(401).json({ error: "INVALID_EMAIL_OR_PASSWORD" });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );

    if (!passwordMatches) {
      res.status(401).json({ error: "INVALID_EMAIL_OR_PASSWORD" });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: "ACCOUNT_DISABLED" });
      return;
    }

    await createSession(user.id, res);

    res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  })
);

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined;

    if (token) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashSessionToken(token) }
      });
    }

    clearSessionCookie(res);
    res.status(200).json({ message: "Logged out successfully" });
  })
);

router.get("/me", requireAuth, (req, res) => {
  const auth = res.locals.auth as {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      createdAt: Date;
    };
  };

  res.status(200).json({ user: auth.user });
});


function hashCode(code: string, userId: string): string {
  return createHash("sha256").update(`${userId}:${code}`).digest("hex");
}

router.post(
  "/forgot-password",
  resetLimiter,
  asyncHandler(async (req, res) => {
    const parsed = forgotSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten().fieldErrors });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, firstName: true, isActive: true }
    });

    if (user?.isActive) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

      await prisma.$transaction([
        prisma.passwordResetCode.deleteMany({ where: { userId: user.id } }),
        prisma.passwordResetCode.create({
          data: {
            userId: user.id,
            codeHash: hashCode(code, user.id),
            expiresAt: new Date(Date.now() + RESET_TTL_MS)
          }
        })
      ]);

      try {
        await sendPasswordResetEmail(user.email, user.firstName, code);
      } catch (error) {
        console.error("Could not send reset email:", error);
      }
    }

    // Same answer whether or not the account exists, so this can't reveal who is registered.
    res.json({ message: "RESET_CODE_SENT_IF_ACCOUNT_EXISTS" });
  })
);

router.post(
  "/reset-password",
  resetLimiter,
  asyncHandler(async (req, res) => {
    const parsed = resetSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.flatten().fieldErrors });
      return;
    }

    const { email, code, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, isActive: true }
    });

    if (!user?.isActive) {
      res.status(400).json({ error: "INVALID_OR_EXPIRED_CODE" });
      return;
    }

    const record = await prisma.passwordResetCode.findFirst({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" }
    });

    if (!record || record.attempts >= MAX_RESET_ATTEMPTS) {
      res.status(400).json({ error: "INVALID_OR_EXPIRED_CODE" });
      return;
    }

    const expected = Buffer.from(record.codeHash, "hex");
    const received = Buffer.from(hashCode(code, user.id), "hex");
    const matches = expected.length === received.length && timingSafeEqual(expected, received);

    if (!matches) {
      await prisma.passwordResetCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } }
      });
      res.status(400).json({ error: "INVALID_OR_EXPIRED_CODE" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // New password, code used up, and every old session signed out.
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      prisma.passwordResetCode.deleteMany({ where: { userId: user.id } }),
      prisma.session.deleteMany({ where: { userId: user.id } })
    ]);

    res.json({ message: "PASSWORD_RESET_SUCCESSFUL" });
  })
);

export default router;
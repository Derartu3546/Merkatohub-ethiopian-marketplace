import type { RequestHandler } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
  SESSION_COOKIE,
  clearSessionCookie,
  hashSessionToken
} from "../modules/auth/session.js";

export const requireAuth: RequestHandler = asyncHandler(
  async (req, res, next) => {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined;

    if (!token) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true
          }
        }
      }
    });

    if (!session || session.expiresAt <= new Date()) {
      if (session) {
        await prisma.session.delete({
          where: { id: session.id }
        });
      }

      clearSessionCookie(res);
      res.status(401).json({ error: "SESSION_INVALID_OR_EXPIRED" });
      return;
    }

    if (!session.user.isActive) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashSessionToken(token) }
      });

      clearSessionCookie(res);
      res.status(403).json({ error: "ACCOUNT_DISABLED" });
      return;
    }

    res.locals.auth = {
      sessionId: session.id,
      user: session.user
    };

    next();
  }
);

export function requireRole(
  ...roles: Array<"CUSTOMER" | "SELLER" | "ADMIN">
): RequestHandler {
  return (req, res, next) => {
    const auth = res.locals.auth as
      | { user: { role: "CUSTOMER" | "SELLER" | "ADMIN" } }
      | undefined;

    if (!auth) {
      res.status(401).json({ error: "AUTHENTICATION_REQUIRED" });
      return;
    }

    if (!roles.includes(auth.user.role)) {
      res.status(403).json({ error: "INSUFFICIENT_PERMISSIONS" });
      return;
    }

    next();
  };
}
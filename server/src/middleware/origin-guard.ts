import type { RequestHandler } from "express";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const originGuard: RequestHandler = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");

  if (!origin) {
    next();
    return;
  }

  let expectedOrigin: string;

  try {
    expectedOrigin = new URL(
      process.env.CLIENT_URL ?? "http://localhost:5173"
    ).origin;
  } catch {
    res.status(500).json({ error: "SERVER_ORIGIN_CONFIGURATION_ERROR" });
    return;
  }

  if (origin !== expectedOrigin) {
    res.status(403).json({ error: "UNTRUSTED_ORIGIN" });
    return;
  }

  next();
};
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/auth.routes.js";
import { originGuard } from "./middleware/origin-guard.js";
import {
  errorHandler,
  notFoundHandler
} from "./middleware/error-handler.js";

import sellerRoutes from "./modules/seller.routes.js";
import adminRoutes from "./modules/admin.routes.js";
import catalogRoutes from "./modules/catalog.routes.js";
import sellerProductRoutes from "./modules/seller-products.routes.js";
import cartRoutes from "./modules/cart.routes.js";
import orderRoutes from "./modules/orders.routes.js";
import paymentRoutes from "./modules/payments/payments.routes.js";
import sellerOrderRoutes from "./modules/seller-orders.routes.js"
import uploadRoutes from "./modules/uploads.routes.js";

const app = express();
// Behind Render and Vercel the real client IP comes from X-Forwarded-For.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));

app.disable("x-powered-by");

app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:5173",
    credentials: true
  })
);

app.use(helmet());
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      (
        req as typeof req & { rawBody?: Buffer }
      ).rawBody = Buffer.from(buffer);
    },
  }),
);

app.use(cookieParser());
app.use(originGuard);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "merkatohub-api"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/sellers",sellerRoutes);
app.use("/api/seller/uploads", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", catalogRoutes);
app.use("/api/seller/products", sellerProductRoutes);
app.use("/api/seller/orders", sellerOrderRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
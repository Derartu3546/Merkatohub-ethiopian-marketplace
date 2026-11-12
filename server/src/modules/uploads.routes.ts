import { Router, type RequestHandler } from "express";
import multer from "multer";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";

const router = Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, ALLOWED.includes(file.mimetype))
});

const receiveImage: RequestHandler = (req, res, next) => {
  upload.single("image")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      res.status(400).json({
        error: error.code === "LIMIT_FILE_SIZE" ? "FILE_TOO_LARGE" : "UPLOAD_FAILED"
      });
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
};

router.post(
  "/",
  requireAuth,
  requireRole("SELLER"),
  receiveImage,
  asyncHandler(async (req, res) => {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_SECRET) {
      res.status(503).json({ error: "UPLOAD_NOT_CONFIGURED" });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: "INVALID_FILE_TYPE" });
      return;
    }

    const file = req.file;

    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: "merkatohub/products", resource_type: "image" }, (error, uploaded) => {
          if (error || !uploaded) reject(error ?? new Error("UPLOAD_FAILED"));
          else resolve(uploaded);
        })
        .end(file.buffer);
    });

    res.status(201).json({ url: result.secure_url });
  })
);

export default router;
import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";
import path from "path";
import fs from "fs";
import multer from "multer";

const router: IRouter = Router();

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

const imageUpload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid image format. Use jpg, png, gif, or webp."));
    }
  },
});

const videoUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid video format. Use mp4, webm, mov, or avi."));
    }
  },
});

router.post("/uploads/image", (req, res): void => {
  imageUpload.single("file")(req, res, (err) => {
    if (err) {
      logger.error({ err }, "Image upload error");
      res.status(400).json({ error: err.message || "Upload failed" });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    logger.info({ filename: req.file.filename }, "Image uploaded");
    res.json({ url: `/api/uploads/${req.file.filename}` });
  });
});

router.post("/uploads/video", (req, res): void => {
  videoUpload.single("file")(req, res, (err) => {
    if (err) {
      logger.error({ err }, "Video upload error");
      res.status(400).json({ error: err.message || "Upload failed" });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    logger.info({ filename: req.file.filename }, "Video uploaded");
    res.json({ url: `/api/uploads/${req.file.filename}` });
  });
});

router.get("/uploads/:filename", (req, res): void => {
  const raw = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const filename = path.basename(raw);
  const filePath = path.join(UPLOADS_DIR, filename);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  res.sendFile(filePath);
});

export default router;

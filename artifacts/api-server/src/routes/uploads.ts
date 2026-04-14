import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";
import path from "path";
import fs from "fs";
import { createHash } from "crypto";

const router: IRouter = Router();

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function parseMultipart(body: Buffer, boundary: string): { buffer: Buffer; ext: string; mime: string } | null {
  const boundaryBuf = Buffer.from("--" + boundary);
  const parts = splitBuffer(body, boundaryBuf);

  for (const part of parts) {
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd === -1) continue;
    const header = part.slice(0, headerEnd).toString();
    if (!header.includes("filename=")) continue;

    const contentTypeMatch = header.match(/Content-Type: ([^\r\n]+)/i);
    const mime = contentTypeMatch ? contentTypeMatch[1].trim() : "image/jpeg";

    let ext = "jpg";
    if (mime.includes("png")) ext = "png";
    else if (mime.includes("gif")) ext = "gif";
    else if (mime.includes("webp")) ext = "webp";
    else if (mime.includes("mp4")) ext = "mp4";
    else if (mime.includes("webm")) ext = "webm";
    else if (mime.includes("mov")) ext = "mov";
    else if (mime.includes("avi")) ext = "avi";

    const buffer = part.slice(headerEnd + 4, part.length - 2);
    if (buffer.length === 0) continue;
    return { buffer, ext, mime };
  }
  return null;
}

router.post("/uploads/image", async (req, res): Promise<void> => {
  const contentType = req.headers["content-type"] ?? "";
  if (!contentType.includes("multipart/form-data")) {
    res.status(400).json({ error: "Content-Type must be multipart/form-data" });
    return;
  }

  const boundary = contentType.split("boundary=")[1];
  if (!boundary) { res.status(400).json({ error: "No boundary in multipart form" }); return; }

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks);

  const parsed = parseMultipart(body, boundary);
  if (!parsed) { res.status(400).json({ error: "No file found in upload" }); return; }

  const hash = createHash("md5").update(parsed.buffer).digest("hex").slice(0, 8);
  const filename = `${Date.now()}-${hash}.${parsed.ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, parsed.buffer);
  logger.info({ filename }, "File uploaded");

  res.json({ url: `/api/uploads/${filename}` });
});

router.post("/uploads/video", async (req, res): Promise<void> => {
  const contentType = req.headers["content-type"] ?? "";
  if (!contentType.includes("multipart/form-data")) {
    res.status(400).json({ error: "Content-Type must be multipart/form-data" });
    return;
  }

  const boundary = contentType.split("boundary=")[1];
  if (!boundary) { res.status(400).json({ error: "No boundary in multipart form" }); return; }

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks);

  const parsed = parseMultipart(body, boundary);
  if (!parsed) { res.status(400).json({ error: "No file found in upload" }); return; }

  if (!["mp4", "webm", "mov", "avi"].includes(parsed.ext)) {
    res.status(400).json({ error: "Invalid video format. Use mp4, webm, mov, or avi." });
    return;
  }

  const hash = createHash("md5").update(parsed.buffer).digest("hex").slice(0, 8);
  const filename = `${Date.now()}-${hash}.${parsed.ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, parsed.buffer);
  logger.info({ filename }, "Video uploaded");

  res.json({ url: `/api/uploads/${filename}` });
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

function splitBuffer(buffer: Buffer, separator: Buffer): Buffer[] {
  const parts: Buffer[] = [];
  let start = 0;

  while (start < buffer.length) {
    const idx = buffer.indexOf(separator, start);
    if (idx === -1) { parts.push(buffer.slice(start)); break; }
    parts.push(buffer.slice(start, idx));
    start = idx + separator.length;
  }

  return parts.filter(p => p.length > 0);
}

export default router;

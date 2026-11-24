import { Router, type Request } from "express";
import multer from "multer";
import { z } from "zod";
import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { images } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import {
  imageFilename,
  removeImageFile,
  saveImageFile,
  sniffImage,
  UPLOAD_MAX_BYTES,
  uploadPath,
} from "@/lib/uploads";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD_MAX_BYTES, files: 1 },
});

const imageIdSchema = z.string().uuid("Id de imagem inválido");

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// Origem pública para montar a URL absoluta da imagem. O Next reescreve
// /api/* para o Express, então a origem final é a do frontend (APP_ORIGIN).
// Sem APP_ORIGIN configurado, usa o host da própria requisição.
function publicOrigin(req: Request): string {
  const configured = (process.env.APP_ORIGIN ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .find(Boolean);
  if (configured) return configured.replace(/\/+$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

function imageUrl(req: Request, id: string): string {
  return `${publicOrigin(req)}/api/uploads/${id}/file`;
}

// Busboy entrega o nome original em latin1; navegadores enviam UTF-8.
function decodeOriginalName(name: string): string {
  return Buffer.from(name, "latin1").toString("utf8").slice(0, 255);
}

// --- Upload ---

router.post("/", requireAuth, upload.any(), async (req, res) => {
  const files: Express.Multer.File[] = Array.isArray(req.files) ? req.files : [];
  const file = files[0];
  if (!file) {
    throw new HttpError(400, "Nenhuma imagem enviada (campo multipart 'image')");
  }
  if (file.size === 0) {
    throw new HttpError(400, "Imagem vazia");
  }

  const sniffed = sniffImage(file.buffer);
  if (!sniffed) {
    throw new HttpError(
      415,
      "Formato de imagem não suportado (use JPEG, PNG, GIF, WebP ou AVIF)",
    );
  }

  const id = crypto.randomUUID();
  const filename = imageFilename(id, sniffed.ext);

  await saveImageFile(filename, file.buffer);
  try {
    const [image] = await db
      .insert(images)
      .values({
        id,
        userId: req.userId ?? "",
        filename,
        originalName: file.originalname
          ? decodeOriginalName(file.originalname)
          : null,
        mimeType: sniffed.mime,
        sizeBytes: file.size,
      })
      .returning({
        id: images.id,
        mimeType: images.mimeType,
        sizeBytes: images.sizeBytes,
        createdAt: images.createdAt,
      });

    res.status(201).json({ ...image, url: imageUrl(req, image.id) });
  } catch (err) {
    // Não deixa arquivo órfão no disco se o registro falhar.
    await removeImageFile(filename);
    throw err;
  }
});

// --- Listagem / metadados (só as do usuário logado) ---

router.get("/", requireAuth, async (req, res) => {
  const { limit, offset } = listSchema.parse(req.query);

  const rows = await db
    .select({
      id: images.id,
      originalName: images.originalName,
      mimeType: images.mimeType,
      sizeBytes: images.sizeBytes,
      createdAt: images.createdAt,
    })
    .from(images)
    .where(eq(images.userId, req.userId ?? ""))
    .orderBy(desc(images.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    images: rows.map((row) => ({ ...row, url: imageUrl(req, row.id) })),
    nextOffset: rows.length === limit ? offset + limit : null,
  });
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = imageIdSchema.parse(String(req.params.id));

  const [image] = await db
    .select({
      id: images.id,
      originalName: images.originalName,
      mimeType: images.mimeType,
      sizeBytes: images.sizeBytes,
      createdAt: images.createdAt,
    })
    .from(images)
    .where(and(eq(images.id, id), eq(images.userId, req.userId ?? "")))
    .limit(1);

  if (!image) throw new HttpError(404, "Imagem não encontrada");

  res.json({ ...image, url: imageUrl(req, image.id) });
});

// --- Arquivo (público: perfis públicos mostram essas imagens em <img>) ---

router.get("/:id/file", async (req, res) => {
  const id = imageIdSchema.parse(String(req.params.id));

  const [image] = await db
    .select({ filename: images.filename, mimeType: images.mimeType })
    .from(images)
    .where(eq(images.id, id))
    .limit(1);

  if (!image) throw new HttpError(404, "Imagem não encontrada");

  res.setHeader("Content-Type", image.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  // O conteúdo é imutável (id UUID novo a cada upload): cache agressivo.
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.sendFile(uploadPath(image.filename), (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: "Imagem não encontrada" });
    }
  });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = imageIdSchema.parse(String(req.params.id));

  const [image] = await db
    .delete(images)
    .where(and(eq(images.id, id), eq(images.userId, req.userId ?? "")))
    .returning({ filename: images.filename });

  if (!image) throw new HttpError(404, "Imagem não encontrada");

  await removeImageFile(image.filename);

  res.status(204).end();
});

export default router;

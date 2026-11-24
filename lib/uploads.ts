import path from "node:path";
import fs from "node:fs/promises";
import { HttpError } from "@/lib/http";

// Pasta onde os arquivos ficam em disco (padrão: "uploads" na raiz do projeto).
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? "uploads");

// Tamanho máximo por imagem (padrão: 5 MB).
const rawMaxBytes = Number(process.env.UPLOAD_MAX_BYTES);
export const UPLOAD_MAX_BYTES =
  Number.isFinite(rawMaxBytes) && rawMaxBytes > 0 ? rawMaxBytes : 5 * 1024 * 1024;

export type SniffedImage = { mime: string; ext: string };

function hasPrefix(buf: Buffer, offset: number, bytes: number[]): boolean {
  return bytes.every((byte, i) => buf[offset + i] === byte);
}

// Identifica o formato pelo conteúdo (magic bytes), não pelo Content-Type nem
// pela extensão declarada pelo cliente — evita gravar HTML/JS disfarçado de
// imagem. SVG é recusado de propósito (XSS quando servido na mesma origem).
export function sniffImage(buf: Buffer): SniffedImage | null {
  // JPEG: FF D8 FF
  if (buf.length >= 3 && hasPrefix(buf, 0, [0xff, 0xd8, 0xff])) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    hasPrefix(buf, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return { mime: "image/png", ext: "png" };
  }
  // GIF: "GIF8"
  if (buf.length >= 4 && hasPrefix(buf, 0, [0x47, 0x49, 0x46, 0x38])) {
    return { mime: "image/gif", ext: "gif" };
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    buf.length >= 12 &&
    hasPrefix(buf, 0, [0x52, 0x49, 0x46, 0x46]) &&
    hasPrefix(buf, 8, [0x57, 0x45, 0x42, 0x50])
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  // AVIF: container ISO BMFF ("ftyp" + marca avif/avis)
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 4, 8) === "ftyp" &&
    ["avif", "avis"].includes(buf.toString("ascii", 8, 12))
  ) {
    return { mime: "image/avif", ext: "avif" };
  }
  return null;
}

// Nome de arquivo seguro: UUID + extensão controlada (nunca vinda do cliente).
export function imageFilename(id: string, ext: string): string {
  return `${id}.${ext}`;
}

const SAFE_FILENAME = /^[0-9a-f]{8}-[0-9a-f-]{27}\.(jpg|png|gif|webp|avif)$/;

export function uploadPath(filename: string): string {
  if (!SAFE_FILENAME.test(filename)) {
    throw new HttpError(400, "Nome de arquivo inválido");
  }
  return path.join(UPLOAD_DIR, filename);
}

export async function saveImageFile(filename: string, data: Buffer): Promise<void> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(uploadPath(filename), data);
}

export async function removeImageFile(filename: string): Promise<void> {
  await fs.rm(uploadPath(filename), { force: true });
}

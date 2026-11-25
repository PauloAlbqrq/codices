import { z } from "zod";
import type { Background, Paint } from "@/types/Paint";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const hexColor = z.string().regex(HEX_COLOR, "Cor deve estar no formato #RRGGBB");

const colorStopSchema = z.object({
  color: hexColor,
  position: z.number().min(0).max(100),
});

const colorPaintSchema = z.object({
  type: z.literal("color"),
  value: hexColor,
});

const gradientPaintSchema = z.object({
  type: z.literal("gradient"),
  angle: z.number().min(0).max(360),
  stops: z.array(colorStopSchema).min(2).max(12),
});

export const httpUrlSchema = z.string().refine((value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}, "URL inválida (deve ser http ou https)");

const imageBackgroundSchema = z.object({
  type: z.literal("image"),
  url: httpUrlSchema,
});

export const paintSchema = z.discriminatedUnion("type", [
  colorPaintSchema,
  gradientPaintSchema,
]);

export const backgroundSchema = z.discriminatedUnion("type", [
  colorPaintSchema,
  gradientPaintSchema,
  imageBackgroundSchema,
]);

export function paintToCss(paint: Paint): string {
  if (paint.type === "color") return paint.value;

  // Formato legado: degradê guardado como string CSS em `value`, sem `stops`.
  if (!Array.isArray((paint as { stops?: unknown }).stops)) {
    const legacyValue = (paint as { value?: unknown }).value;
    return typeof legacyValue === "string" ? legacyValue : "";
  }

  const stops = paint.stops
    .map((stop) => `${stop.color} ${stop.position}%`)
    .join(", ");
  return `linear-gradient(${paint.angle}deg, ${stops})`;
}

export function backgroundToCss(background: Background): string {
  if (background.type === "image") return `url("${background.url}")`;
  return paintToCss(background);
}

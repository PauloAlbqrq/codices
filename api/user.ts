import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  borderRadiusChoices,
  fontChoices,
  notificationPreferences,
  profiles,
  profileStyles,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import {
  backgroundSchema,
  httpUrlSchema,
  paintSchema,
} from "@/lib/paint";
import { iconStyles } from "@/types/IconType";

const router = Router();
router.use(requireAuth);

const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1).max(50).optional(),
    bio: z.string().max(500).nullable().optional(),
    avatarUrl: httpUrlSchema.nullable().optional(),
    bannerUrl: httpUrlSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nenhum campo para atualizar");

router.patch("/profile", async (req, res) => {
  const input = profileUpdateSchema.parse(req.body);

  // handle é imutável por design (o banco também protege via trigger)
  if ("handle" in (req.body as Record<string, unknown>)) {
    throw new HttpError(400, "O handle é imutável");
  }

  const [updated] = await db
    .update(profiles)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(profiles.userId, req.userId ?? ""))
    .returning({
      handle: profiles.handle,
      displayName: profiles.displayName,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      bannerUrl: profiles.bannerUrl,
      updatedAt: profiles.updatedAt,
    });

  if (!updated) throw new HttpError(404, "Perfil não encontrado");

  res.json(updated);
});

const stylesUpdateSchema = z
  .object({
    background: backgroundSchema.optional(),
    cardBackground: backgroundSchema.optional(),
    textColor: paintSchema.optional(),
    postTextColor: paintSchema.optional(),
    headerColor: paintSchema.optional(),
    accentColor: paintSchema.optional(),
    buttonColor: paintSchema.optional(),
    buttonTextColor: paintSchema.optional(),
    borderColor: paintSchema.optional(),
    borderRadius: z.enum(borderRadiusChoices).optional(),
    fontChoice: z.enum(fontChoices).optional(),
    iconStyle: z.enum(iconStyles).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nenhum campo para atualizar");

router.patch("/styles", async (req, res) => {
  const input = stylesUpdateSchema.parse(req.body);

  const [updated] = await db
    .update(profileStyles)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(profileStyles.userId, req.userId ?? ""))
    .returning({
      background: profileStyles.background,
      cardBackground: profileStyles.cardBackground,
      textColor: profileStyles.textColor,
      postTextColor: profileStyles.postTextColor,
      headerColor: profileStyles.headerColor,
      accentColor: profileStyles.accentColor,
      buttonColor: profileStyles.buttonColor,
      buttonTextColor: profileStyles.buttonTextColor,
      borderColor: profileStyles.borderColor,
      borderRadius: profileStyles.borderRadius,
      fontChoice: profileStyles.fontChoice,
      iconStyle: profileStyles.iconStyle,
    });

  if (!updated) throw new HttpError(404, "Estilos não encontrados");

  res.json(updated);
});

router.get("/notification-preferences", async (req, res) => {
  const [prefs] = await db
    .select({
      deliveryHour: notificationPreferences.deliveryHour,
      timezone: notificationPreferences.timezone,
      enabled: notificationPreferences.enabled,
    })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, req.userId ?? ""))
    .limit(1);

  if (!prefs) throw new HttpError(404, "Preferências não encontradas");

  res.json(prefs);
});

const preferencesUpdateSchema = z
  .object({
    deliveryHour: z.number().int().min(0).max(23).optional(),
    timezone: z.string().max(64).optional(),
    enabled: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nenhum campo para atualizar");

router.patch("/notification-preferences", async (req, res) => {
  const input = preferencesUpdateSchema.parse(req.body);

  const [updated] = await db
    .update(notificationPreferences)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(notificationPreferences.userId, req.userId ?? ""))
    .returning({
      deliveryHour: notificationPreferences.deliveryHour,
      timezone: notificationPreferences.timezone,
      enabled: notificationPreferences.enabled,
    });

  if (!updated) throw new HttpError(404, "Preferências não encontradas");

  res.json(updated);
});

export default router;

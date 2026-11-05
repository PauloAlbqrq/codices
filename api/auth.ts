import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  notificationPreferences,
  profiles,
  profileStyles,
  users,
} from "@/db/schema";
import { issueTokens, requireAuth, revokeRefreshToken, rotateRefreshToken } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { hashPassword, verifyPassword } from "@/lib/password";

const router = Router();

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email inválido");

export const handleSchema = z
  .string()
  .regex(
    /^[a-z0-9_]{3,30}$/,
    "Handle deve ter de 3 a 30 caracteres: Apenas letras minúsculas, sem número ou caractéres especiais",
  );

const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Senha deve ter pelo menos 8 caracteres").max(72),
  handle: handleSchema,
  displayName: z
    .string()
    .trim()
    .min(1, "Nome de exibição é obrigatório")
    .max(50),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Senha é obrigatória"),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token é obrigatório"),
});

router.post("/register", async (req, res) => {
  const input = registerSchema.parse(req.body);
  const passwordHash = await hashPassword(input.password);

  const userId = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ email: input.email, passwordHash })
      .returning({ id: users.id });
    await tx.insert(profiles).values({
      userId: user.id,
      handle: input.handle,
      displayName: input.displayName,
    });
    await tx.insert(profileStyles).values({ userId: user.id });
    await tx.insert(notificationPreferences).values({ userId: user.id });
    return user.id;
  });

  res.status(201).json(await issueTokens(userId));
});

router.post("/login", async (req, res) => {
  const input = loginSchema.parse(req.body);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new HttpError(401, "Email ou senha incorretos");
  }

  res.json(await issueTokens(user.id));
});

router.post("/refresh", async (req, res) => {
  const input = refreshSchema.parse(req.body);
  res.json(await rotateRefreshToken(input.refreshToken));
});

router.post("/logout", async (req, res) => {
  const input = refreshSchema.parse(req.body);
  await revokeRefreshToken(input.refreshToken);
  res.status(204).end();
});

router.get("/me", requireAuth, async (req, res) => {
  const [row] = await db
    .select({
      user: { id: users.id, email: users.email, createdAt: users.createdAt },
      profile: {
        handle: profiles.handle,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        bannerUrl: profiles.bannerUrl,
      },
      styles: {
        background: profileStyles.background,
        cardBackground: profileStyles.cardBackground,
        textColor: profileStyles.textColor,
        accentColor: profileStyles.accentColor,
        buttonColor: profileStyles.buttonColor,
        buttonTextColor: profileStyles.buttonTextColor,
        borderColor: profileStyles.borderColor,
        borderRadius: profileStyles.borderRadius,
        fontChoice: profileStyles.fontChoice,
      },
    })
    .from(users)
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .innerJoin(profileStyles, eq(profileStyles.userId, users.id))
    .where(eq(users.id, req.userId ?? ""))
    .limit(1);

  if (!row) throw new HttpError(404, "Usuário não encontrado");

  res.json(row);
});

export default router;

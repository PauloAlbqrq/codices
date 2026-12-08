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
import {
  clearRefreshCookie,
  getRefreshCookie,
  issueTokens,
  requireAuth,
  revokeRefreshToken,
  rotateRefreshToken,
  sameOriginCheck,
  setRefreshCookie,
} from "@/lib/auth";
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

router.post("/register", sameOriginCheck, async (req, res) => {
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

  const tokens = await issueTokens(userId);
  setRefreshCookie(res, tokens.refreshToken);
  res.status(201).json({ accessToken: tokens.accessToken });
});

router.post("/login", sameOriginCheck, async (req, res) => {
  const input = loginSchema.parse(req.body);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new HttpError(401, "Email ou senha incorretos");
  }

  const tokens = await issueTokens(user.id);
  setRefreshCookie(res, tokens.refreshToken);
  res.json({ accessToken: tokens.accessToken });
});

router.post("/refresh", sameOriginCheck, async (req, res) => {
  const refreshToken = getRefreshCookie(req);
  if (!refreshToken) {
    throw new HttpError(401, "Refresh token ausente");
  }

  try {
    const tokens = await rotateRefreshToken(refreshToken);
    setRefreshCookie(res, tokens.refreshToken);
    res.json({ accessToken: tokens.accessToken });
  } catch (err) {
    // Token inválido/expirado/reusado: descarta o cookie para o cliente
    // voltar ao fluxo de login em vez de insistir num token morto.
    if (err instanceof HttpError && err.status === 401) {
      clearRefreshCookie(res);
    }
    throw err;
  }
});

router.post("/logout", sameOriginCheck, async (req, res) => {
  const refreshToken = getRefreshCookie(req);
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }
  clearRefreshCookie(res);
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
        postTextColor: profileStyles.postTextColor,
        headerColor: profileStyles.headerColor,
        accentColor: profileStyles.accentColor,
        buttonColor: profileStyles.buttonColor,
        buttonTextColor: profileStyles.buttonTextColor,
        borderColor: profileStyles.borderColor,
        borderRadius: profileStyles.borderRadius,
        fontChoice: profileStyles.fontChoice,
        iconStyle: profileStyles.iconStyle,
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

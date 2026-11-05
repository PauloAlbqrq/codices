import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { and, eq, isNull, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { refreshTokens } from "@/db/schema";
import { HttpError } from "@/lib/http";

// Em produção defina JWT_SECRET no ambiente. O fallback existe só para desenvolvimento.
const JWT_SECRET = process.env.JWT_SECRET ?? "codices-dev-secret";

// Access token: JWT de vida curta, enviado no header Authorization.
const ACCESS_TOKEN_TTL = (process.env.JWT_ACCESS_TTL ??
  "15m") as jwt.SignOptions["expiresIn"];

// Refresh token: string opaca, com rotação. Guardado (hasheado) no banco.
const rawRefreshTtlDays = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30);
const REFRESH_TOKEN_TTL_MS =
  (Number.isFinite(rawRefreshTtlDays) && rawRefreshTtlDays > 0
    ? rawRefreshTtlDays
    : 30) *
  24 * 60 * 60 * 1000;

export function signAccessToken(userId: string): string {
  return jwt.sign({ sub: userId, type: "access" }, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
}

export function verifyAccessToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (
      typeof payload === "object" &&
      payload !== null &&
      payload.type === "access" &&
      typeof payload.sub === "string"
    ) {
      return payload.sub;
    }
    return null;
  } catch {
    return null;
  }
}

function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function generateRefreshToken(): string {
  // 384 bits de aleatoriedade — impraticável de adivinhar.
  return crypto.randomBytes(48).toString("base64url");
}

function refreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
}

/** Emite um novo par de tokens (access + refresh) para o usuário. */
export async function issueTokens(userId: string) {
  const refreshToken = generateRefreshToken();
  const familyId = crypto.randomUUID();

  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    familyId,
    expiresAt: refreshExpiry(),
  });

  return {
    accessToken: signAccessToken(userId),
    refreshToken,
  };
}

/**
 * Rotaciona um refresh token: revoga o apresentado e emite um novo da mesma
 * família. Se o token apresentado já estava revogado, considera reuso e
 * revoga a família inteira (todas as sessões daquela família caem).
 */
export async function rotateRefreshToken(presentedToken: string) {
  const tokenHash = hashRefreshToken(presentedToken);

  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .limit(1);

  if (!row) {
    throw new HttpError(401, "Refresh token inválido");
  }

  if (row.revokedAt) {
    // Reuso detectado: invalida a família inteira.
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.familyId, row.familyId));
    throw new HttpError(401, "Refresh token inválido");
  }

  if (row.expiresAt.getTime() <= Date.now()) {
    throw new HttpError(401, "Refresh token expirado");
  }

  const newRefreshToken = generateRefreshToken();

  await db.transaction(async (tx) => {
    await tx
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, row.id));
    await tx.insert(refreshTokens).values({
      userId: row.userId,
      tokenHash: hashRefreshToken(newRefreshToken),
      familyId: row.familyId,
      expiresAt: refreshExpiry(),
    });
    // Limpeza oportunística: remove tokens expirados do mesmo usuário.
    await tx
      .delete(refreshTokens)
      .where(
        and(
          eq(refreshTokens.userId, row.userId),
          lt(refreshTokens.expiresAt, new Date()),
        ),
      );
  });

  return {
    accessToken: signAccessToken(row.userId),
    refreshToken: newRefreshToken,
  };
}

/** Revoga um refresh token. Idempotente: tokens inexistentes/revogados são ignorados. */
export async function revokeRefreshToken(presentedToken: string): Promise<void> {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.tokenHash, hashRefreshToken(presentedToken)),
        isNull(refreshTokens.revokedAt),
      ),
    );
}

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length);
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const userId = verifyAccessToken(bearerToken(req) ?? "");
  if (!userId) {
    next(new HttpError(401, "Access token inválido ou expirado"));
    return;
  }
  req.userId = userId;
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = bearerToken(req);
  req.userId = token ? (verifyAccessToken(token) ?? undefined) : undefined;
  next();
}

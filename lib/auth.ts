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
  24 *
  60 *
  60 *
  1000;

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
export async function revokeRefreshToken(
  presentedToken: string,
): Promise<void> {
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

// --- Cookie do refresh token ---

export const REFRESH_COOKIE = "refresh_token";

// HttpOnly: JavaScript não lê o valor (mitiga roubo via XSS).
// SameSite=Lax: navegador não envia o cookie em POST cross-site (mitiga CSRF).
// Path=/api/auth: o cookie só acompanha as rotas de auth.
// Secure: só em produção (ou forçado via COOKIE_SECURE) — cookies Secure não
// são gravados em conexões http.
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure:
    process.env.COOKIE_SECURE === "true" ||
    process.env.NODE_ENV === "production",
  path: "/api/auth/refresh",
  maxAge: REFRESH_TOKEN_TTL_MS,
};

export function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE, refreshToken, REFRESH_COOKIE_OPTIONS);
}

export function clearRefreshCookie(res: Response): void {
  // clearCookie precisa das mesmas opções; sem maxAge, para que o Expires
  // no passado não seja sobreposto por um Max-Age futuro.
  const { maxAge: _maxAge, ...options } = REFRESH_COOKIE_OPTIONS;
  res.clearCookie(REFRESH_COOKIE, options);
}

/** Lê o refresh token do cookie (sem cookie-parser). */
export function getRefreshCookie(req: Request): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === REFRESH_COOKIE) {
      return rest.join("=");
    }
  }
  return null;
}

// --- Proteção CSRF ---

// Origens aceitas para requisições de navegador com cookie. O browser só
// conversa com a origem do frontend (Next), então aceitamos a própria
// origem da requisição e as listadas em APP_ORIGIN (separadas por vírgula).
// APP_ORIGIN é necessário quando o proxy reescreve o header Host.
const APP_ORIGINS = (process.env.APP_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function normalizeHost(value: string): string | null {
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : `http://${value}`,
    );
    return url.host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Bloqueia requisições de navegador vindas de outra origem (CSRF). Sem
 * `Origin`/`Sec-Fetch-Site` (curl, apps) a requisição passa: clientes não
 * navegador não são vetor de CSRF.
 */
export function sameOriginCheck(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (req.headers["sec-fetch-site"] === "cross-site") {
    next(new HttpError(403, "Origem não permitida"));
    return;
  }

  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const originHost = normalizeHost(origin);
  if (!originHost) {
    next(new HttpError(403, "Origem inválida"));
    return;
  }

  const requestHost = normalizeHost(req.headers.host ?? "");
  const allowed = APP_ORIGINS.map(normalizeHost).filter(
    (host): host is string => host !== null,
  );

  if (originHost === requestHost || allowed.includes(originHost)) {
    next();
    return;
  }

  next(new HttpError(403, "Origem não permitida"));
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

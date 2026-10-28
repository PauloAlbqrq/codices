import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { HttpError } from "@/lib/http";

// Em produção defina JWT_SECRET no ambiente. O fallback existe só para desenvolvimento.
const JWT_SECRET = process.env.JWT_SECRET ?? "codices-dev-secret";
const TOKEN_TTL = "30d";

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (typeof payload === "object" && typeof payload.sub === "string") {
      return payload.sub;
    }
    return null;
  } catch {
    return null;
  }
}

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length);
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const userId = verifyToken(bearerToken(req) ?? "");
  if (!userId) {
    next(new HttpError(401, "Não autenticado"));
    return;
  }
  req.userId = userId;
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = bearerToken(req);
  req.userId = token ? (verifyToken(token) ?? undefined) : undefined;
  next();
}

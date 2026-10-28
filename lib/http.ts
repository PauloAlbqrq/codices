import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const uniqueViolationMessages: Record<string, string> = {
  users_email_key: "Este email já está cadastrado",
  profiles_handle_key: "Este handle já está em uso",
};

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validação falhou",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  // JSON malformado no body
  if (err instanceof SyntaxError && (err as { status?: number }).status === 400) {
    return res.status(400).json({ error: "JSON inválido" });
  }

  const pgError = err as { code?: string; constraint?: string; message?: string };
  if (pgError.code === "23505") {
    const message =
      uniqueViolationMessages[pgError.constraint ?? ""] ??
      pgError.message ??
      "Registro duplicado";
    return res.status(409).json({ error: message });
  }
  if (pgError.code === "23503") {
    return res.status(409).json({ error: "Registro referenciado não existe" });
  }
  if (pgError.code === "23514") {
    return res.status(400).json({ error: "Valor inválido" });
  }

  console.error(err);
  return res.status(500).json({ error: "Erro interno do servidor" });
}

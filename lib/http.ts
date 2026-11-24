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

  // Body maior que o limite do parser (ex.: JSON > 1 MB)
  if ((err as { status?: number }).status === 413) {
    return res.status(413).json({ error: "Conteúdo excede o tamanho máximo permitido" });
  }

  // Erros do multer (upload de imagens)
  const multerErr = err as { name?: string; code?: string };
  if (multerErr.name === "MulterError") {
    if (multerErr.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Imagem excede o tamanho máximo permitido" });
    }
    if (multerErr.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({ error: "Envie apenas uma imagem por upload" });
    }
    return res.status(400).json({ error: "Upload inválido" });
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

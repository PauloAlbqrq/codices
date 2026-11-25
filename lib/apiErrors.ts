import { isAxiosError } from "axios";

// Extrai uma mensagem amigável de um erro de requisição.
// O backend responde com `{ error: "..." }` e, em falhas de validação,
// também com `details: [{ path, message }]`.
export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: string; details?: Array<{ path?: string; message?: string }> }
      | undefined;

    if (Array.isArray(data?.details) && data.details.length > 0) {
      const messages = [
        ...new Set(
          data.details
            .map((detail) => detail.message)
            .filter((message): message is string => Boolean(message)),
        ),
      ];

      if (messages.length > 0) {
        return messages.join(" ");
      }
    }

    if (data?.error) {
      return data.error;
    }

    if (error.code === "ECONNABORTED" || error.code === "ERR_NETWORK") {
      return "Não foi possível conectar ao servidor";
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Algo deu errado";
}

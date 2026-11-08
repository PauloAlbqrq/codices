import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import useUserStore from "@/storage/userStore";

export const api = axios.create({
  baseURL: `/api/`,
  // Same-origin o cookie já vai sozinho; com isso fica explícito (e já
  // funcionaria caso a API passe a ser chamada de outra origem).
  withCredentials: true,
});

// 401 nessas rotas NÃO deve disparar o refresh (senha errada, cookie
// ausente etc.) — senão vira loop infinito.
const AUTH_ROUTES = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

const isAuthRoute = (url?: string) =>
  !!url && AUTH_ROUTES.some((route) => url.startsWith(route));

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// --- Interceptor de requisição ---
// Anexa o access token atual do store em toda chamada. O store é a fonte
// única da verdade (getState funciona fora do React).
api.interceptors.request.use((config) => {
  const { accessToken } = useUserStore.getState();
  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});

// --- Interceptor de resposta ---
// Em 401 de rota protegida: renova o access token UMA vez e repete a chamada.

// Deduplica refreshes concorrentes: várias chamadas falhando ao mesmo tempo
// compartilham a mesma Promise de refresh.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    // axios puro (sem os interceptors do `api`) para o refresh não ser
    // interceptado por ele mesmo. Sem body: o refresh token vai no cookie
    // HttpOnly automaticamente.
    const { data } = await axios.post<{ accessToken: string }>(
      "/api/auth/refresh",
    );
    useUserStore.getState().setAccessToken(data.accessToken);
    return data.accessToken;
  } catch {
    // Cookie ausente/expirado/revogado (reuso): sessão acabou. Limpa o
    // store para a UI reagir (ex.: mostrar botão "Entrar").
    useUserStore.getState().setAccessToken(null);
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;

    // Não renova quando:
    // - não é 401 (erro de outro tipo)
    // - não há config (erro sem requisição associada)
    // - é uma rota de auth (senão o refresh falho viraria loop)
    // - já foi retentada (garante no máximo 1 retry)
    if (
      error.response?.status !== 401 ||
      !config ||
      config._retried ||
      isAuthRoute(config.url)
    ) {
      throw error;
    }

    config._retried = true;

    // Várias respostas 401 simultâneas → um único POST /auth/refresh.
    refreshPromise ??= refreshAccessToken();
    const accessToken = await refreshPromise;
    refreshPromise = null;

    if (!accessToken) {
      // Refresh falhou: deixa o 401 original chegar na UI (ex.: redirect
      // para /login), em vez de mascarar o erro.
      throw error;
    }

    // Repete a requisição original com o token novo.
    config.headers.set("Authorization", `Bearer ${accessToken}`);
    return api(config);
  },
);

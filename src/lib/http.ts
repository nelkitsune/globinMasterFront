import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { readLocaleCookie } from "@/i18n/client";

/**
 * Cliente HTTP único para hablar con la API de Goblin Master.
 *
 * NEXT_PUBLIC_API_URL es el origen del backend (por ejemplo http://localhost:8080).
 * Las rutas se escriben completas: "/auth/login", "/api/campaigns", etc.
 * Si la variable termina en "/api" se recorta, por compatibilidad con la
 * configuración anterior.
 */
const resolveBaseUrl = (): string => {
  const raw = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
  return raw.replace(/\/+$/, "").replace(/\/api$/, "");
};

export const API_BASE_URL = resolveBaseUrl();

export const TOKEN_STORAGE_KEY = "token";
export const USER_STORAGE_KEY = "user";

/** Evento global que se emite cuando el backend rechaza la sesión (401). */
export const SESSION_EXPIRED_EVENT = "goblinmaster:session-expired";

export const readStoredToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!raw || raw === "undefined" || raw === "null") {
    if (raw) window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  }
  return raw;
};

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

const isPublicAuthRoute = (url: string) =>
  url.includes("/auth/login") || url.includes("/auth/register");

http.interceptors.request.use((config) => {
  const token = readStoredToken();
  const url = config.url ?? "";
  // Idioma de la interfaz: el backend responde los textos y los errores en ese idioma.
  // Una ficha puede pedir el otro con ?lang=, que tiene prioridad.
  if (typeof window !== "undefined") config.headers["Accept-Language"] = readLocaleCookie();
  if (token && !isPublicAuthRoute(url)) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retryCount?: number };

const MAX_GET_RETRIES = 2;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    // Reintenta lecturas solo ante errores de red (servidor caído o reiniciándose).
    const isNetworkError = !error.response;
    const isGet = (config?.method ?? "").toLowerCase() === "get";
    if (config && isNetworkError && isGet && (config._retryCount ?? 0) < MAX_GET_RETRIES) {
      config._retryCount = (config._retryCount ?? 0) + 1;
      await sleep(400 * config._retryCount);
      return http(config);
    }

    // Sesión vencida o inválida: avisamos a la app para que cierre la sesión.
    const url = config?.url ?? "";
    if (status === 401 && !url.includes("/auth/") && readStoredToken()) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      }
    }

    return Promise.reject(error);
  }
);

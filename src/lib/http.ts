import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { readLocaleCookie } from "@/i18n/client";

/**
 * Cliente HTTP único para hablar con la API de Goblin Master.
 *
 * En el navegador las rutas son relativas ("/api/campaigns", "/auth/login"): Next las reenvía
 * al backend (rewrites en next.config.ts), así todo es del mismo origen.
 *
 * La sesión viaja en la cookie HttpOnly gm_session, que el navegador manda solo y este código
 * no puede leer. Para las escrituras, axios copia la cookie XSRF-TOKEN en el header
 * X-XSRF-TOKEN (protección CSRF que exige el backend).
 */
export const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/+$/, "");

/** Cookie no secreta que indica que hay sesión ("1"). La sesión real es gm_session (HttpOnly). */
export const SESSION_HINT_COOKIE = "gm_auth";

/** Evento global que se emite cuando el backend rechaza la sesión (401). */
export const SESSION_EXPIRED_EVENT = "goblinmaster:session-expired";

/** true si el navegador tiene la cookie que indica una sesión iniciada. */
export const hasSessionHint = (): boolean =>
  typeof document !== "undefined" && new RegExp(`(?:^|; )${SESSION_HINT_COOKIE}=1(?:;|$)`).test(document.cookie);

export const http = axios.create({
  baseURL: typeof window === "undefined" ? BACKEND_URL : "",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
});

http.interceptors.request.use((config) => {
  // Idioma de la interfaz: el backend responde los textos y los errores en ese idioma.
  // Una ficha puede pedir el otro con ?lang=, que tiene prioridad.
  if (typeof window !== "undefined") config.headers["Accept-Language"] = readLocaleCookie();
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

    // Sesión vencida o revocada: avisamos a la app, que la cierra si estaba iniciada. No se mira
    // la cookie gm_auth: si la sesión se cerró en otra ventana, el backend ya la borró.
    const url = config?.url ?? "";
    if (status === 401 && typeof window !== "undefined" && !url.includes("/auth/login") && !url.includes("/auth/register")) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  }
);

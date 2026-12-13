import axios from "axios";
import { readLocaleCookie } from "@/i18n/client";

/** Cuerpo de error que devuelve el backend (GlobalExceptionHandler). */
export type ApiErrorBody = {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
};

/**
 * Mensajes de error genéricos. Este módulo se usa fuera de los componentes (en el store y en
 * los hooks), así que no puede usar useTranslations: toma el idioma de la cookie.
 * El backend ya devuelve sus mensajes en el idioma de la interfaz (Accept-Language).
 */
const MESSAGES = {
  es: {
    400: "Revisá los datos ingresados.",
    401: "Tu sesión venció. Iniciá sesión de nuevo.",
    403: "No tenés permiso para realizar esta acción.",
    404: "No encontramos lo que buscabas.",
    409: "Ya existe un registro con esos datos.",
    413: "El archivo supera el tamaño máximo permitido.",
    500: "El servidor tuvo un problema. Intentá de nuevo en unos minutos.",
    503: "El servicio no está disponible en este momento. Intentá de nuevo en unos minutos.",
    unexpected: "Ocurrió un error inesperado.",
    network: "No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.",
    invalidSession: "El servidor no devolvió una sesión válida.",
    loginFailed: "No pudimos iniciar sesión.",
    registerFailed: "No pudimos crear la cuenta.",
    imageTooLarge: "La imagen pesa más de 5 MB, que es el máximo.",
    imageType: "Usá una imagen JPG, PNG o WebP.",
    imageMissing: "El servidor no devolvió la imagen.",
  },
  en: {
    400: "Check the data you entered.",
    401: "Your session expired. Sign in again.",
    403: "You don't have permission to do this.",
    404: "We couldn't find what you were looking for.",
    409: "A record with that data already exists.",
    413: "The file exceeds the maximum allowed size.",
    500: "The server had a problem. Try again in a few minutes.",
    503: "The service is unavailable right now. Try again in a few minutes.",
    unexpected: "An unexpected error occurred.",
    network: "We couldn't reach the server. Check your connection and try again.",
    invalidSession: "The server didn't return a valid session.",
    loginFailed: "We couldn't sign you in.",
    registerFailed: "We couldn't create the account.",
    imageTooLarge: "The image is larger than 5 MB, which is the maximum.",
    imageType: "Use a JPG, PNG or WebP image.",
    imageMissing: "The server didn't return the image.",
  },
} as const;

export type ErrorKey = keyof (typeof MESSAGES)["es"];

/** Mensaje genérico en el idioma actual de la interfaz. */
export const translateError = (key: ErrorKey): string => MESSAGES[readLocaleCookie()][key];

/** Devuelve el cuerpo de error del backend, si la respuesta lo trae. */
export const getApiErrorBody = (error: unknown): ApiErrorBody | null => {
  if (!axios.isAxiosError(error)) return null;
  const data = error.response?.data;
  if (data && typeof data === "object") return data as ApiErrorBody;
  return null;
};

export const getErrorStatus = (error: unknown): number | undefined =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

/** Errores por campo devueltos por la validación del backend. */
export const getFieldErrors = (error: unknown): Record<string, string> =>
  getApiErrorBody(error)?.fieldErrors ?? {};

/**
 * Convierte cualquier error (axios, Error, string) en un mensaje legible para
 * mostrar en la interfaz.
 */
export const getErrorMessage = (error: unknown, fallback = translateError("unexpected")): string => {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return translateError("network");
    }
    const body = getApiErrorBody(error);
    const status = error.response.status;
    // El 503 también trae un mensaje pensado para el usuario (qué servicio falta); los demás
    // 5xx no: pueden ser errores internos.
    if (body?.message && (status < 500 || status === 503)) return body.message;
    if (body?.fieldErrors) {
      const first = Object.values(body.fieldErrors)[0];
      if (first) return first;
    }
    if (typeof error.response.data === "string" && error.response.data && status < 500) {
      return error.response.data;
    }
    return status in MESSAGES.es ? translateError(status as ErrorKey) : fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
};

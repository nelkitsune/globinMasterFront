import axios from "axios";

/** Cuerpo de error que devuelve el backend (GlobalExceptionHandler). */
export type ApiErrorBody = {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
};

const STATUS_MESSAGES: Record<number, string> = {
  400: "Revisá los datos ingresados.",
  401: "Tu sesión venció. Iniciá sesión de nuevo.",
  403: "No tenés permiso para realizar esta acción.",
  404: "No encontramos lo que buscabas.",
  409: "Ya existe un registro con esos datos.",
  413: "El archivo supera el tamaño máximo permitido.",
  500: "El servidor tuvo un problema. Intentá de nuevo en unos minutos.",
};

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
export const getErrorMessage = (error: unknown, fallback = "Ocurrió un error inesperado."): string => {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return "No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.";
    }
    const body = getApiErrorBody(error);
    const status = error.response.status;
    if (body?.message && status < 500) return body.message;
    if (body?.fieldErrors) {
      const first = Object.values(body.fieldErrors)[0];
      if (first) return first;
    }
    if (typeof error.response.data === "string" && error.response.data && status < 500) {
      return error.response.data;
    }
    return STATUS_MESSAGES[status] ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
};

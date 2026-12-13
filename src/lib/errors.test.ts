import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { writeLocaleCookie } from "@/i18n/client";
import { getErrorMessage, getErrorStatus, getFieldErrors, translateError } from "./errors";

const httpError = (status: number, data?: unknown) => {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: "", headers: {}, config } as AxiosResponse;
  return new AxiosError("fallo", "ERR", config, undefined, response);
};

// FU-02
describe("errors", () => {
  it("usa el mensaje del backend en errores 4xx", () => {
    expect(getErrorMessage(httpError(409, { message: "El email ya está registrado." }))).toBe("El email ya está registrado.");
  });

  it("no muestra el mensaje del backend en errores 5xx", () => {
    expect(getErrorMessage(httpError(500, { message: "NullPointerException" }))).toBe(translateError(500));
  });

  it("usa un mensaje genérico según el estado si el backend no manda texto", () => {
    expect(getErrorMessage(httpError(403))).toBe("No tenés permiso para realizar esta acción.");
    expect(getErrorMessage(httpError(413))).toBe(translateError(413));
  });

  it("IF-07: el 503 muestra el mensaje del backend (qué servicio falta) o uno genérico", () => {
    expect(getErrorMessage(httpError(503, { message: "El servicio de imágenes no está disponible." }))).toBe(
      "El servicio de imágenes no está disponible.",
    );
    expect(getErrorMessage(httpError(503))).toBe(translateError(503));
  });

  it("reconoce un error de red", () => {
    expect(getErrorMessage(new AxiosError("Network Error"))).toBe(translateError("network"));
  });

  it("devuelve el primer error por campo y el estado", () => {
    const err = httpError(400, { fieldErrors: { email: "Email inválido" } });
    expect(getFieldErrors(err)).toEqual({ email: "Email inválido" });
    expect(getErrorMessage(err)).toBe("Email inválido");
    expect(getErrorStatus(err)).toBe(400);
  });

  it("acepta Error, string y valores desconocidos", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage("texto")).toBe("texto");
    expect(getErrorMessage(42, "respaldo")).toBe("respaldo");
  });

  it("traduce según la cookie de idioma", () => {
    writeLocaleCookie("en");
    expect(getErrorMessage(httpError(404))).toBe("We couldn't find what you were looking for.");
  });
});

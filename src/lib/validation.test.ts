import { describe, expect, it } from "vitest";
import { isEmail, isStrongPassword, validateLoginForm, validateRegisterForm } from "./validation";

// FU-01
describe("validation", () => {
  it("valida emails", () => {
    expect(isEmail("ana@example.com")).toBe(true);
    expect(isEmail("  ana@example.com  ")).toBe(true);
    expect(isEmail("ana@")).toBe(false);
    expect(isEmail("ana example.com")).toBe(false);
  });

  it("exige mayúscula, minúscula y número, igual que el backend", () => {
    expect(isStrongPassword("Prueba1234")).toBe(true);
    expect(isStrongPassword("prueba1234")).toBe(false);
    expect(isStrongPassword("PRUEBA1234")).toBe(false);
    expect(isStrongPassword("PruebaSinNumero")).toBe(false);
  });

  it("login: campos requeridos y email válido", () => {
    expect(validateLoginForm({ email: "", password: "" })).toEqual({ email: "emailRequired", password: "passwordRequired" });
    expect(validateLoginForm({ email: "x", password: "a" })).toEqual({ email: "emailInvalid", password: "" });
    expect(validateLoginForm({ email: "a@b.co", password: "a" })).toEqual({ email: "", password: "" });
  });

  it("registro: largo del usuario, contraseña y confirmación", () => {
    const ok = { username: "ana", email: "a@b.co", password: "Prueba1234", confirmPassword: "Prueba1234" };
    expect(Object.values(validateRegisterForm(ok)).every((v) => v === "")).toBe(true);
    expect(validateRegisterForm({ ...ok, username: "ab" }).username).toBe("usernameMin");
    expect(validateRegisterForm({ ...ok, username: "a".repeat(51) }).username).toBe("usernameMax");
    expect(validateRegisterForm({ ...ok, password: "Ab1", confirmPassword: "Ab1" }).password).toBe("passwordMin");
    expect(validateRegisterForm({ ...ok, password: "prueba1234", confirmPassword: "prueba1234" }).password).toBe("passwordStrength");
    expect(validateRegisterForm({ ...ok, confirmPassword: "Otra1234" }).confirmPassword).toBe("passwordMismatch");
  });
});

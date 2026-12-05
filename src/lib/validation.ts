export const isNotEmpty = (v: string) => v.trim().length > 0;

export const minLength = (v: string, min: number) => v.trim().length >= min;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Misma regla que el backend: mayúscula, minúscula y número. */
export const isStrongPassword = (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v);

/**
 * Regla de validación. `message` es una clave del espacio "validation" de messages/*.json:
 * el formulario la traduce con useTranslations("validation"). Un resultado vacío es válido.
 */
export type FieldRule = {
  check: (v: string) => boolean;
  message: string;
};

export function runRules(value: string, rules: FieldRule[]) {
  for (const r of rules) {
    if (!r.check(value)) return r.message;
  }
  return "";
}

export function validateLoginForm(payload: { email: string; password: string }) {
  return {
    email: runRules(payload.email, [
      { check: isNotEmpty, message: "emailRequired" },
      { check: isEmail, message: "emailInvalid" },
    ]),
    password: runRules(payload.password, [{ check: isNotEmpty, message: "passwordRequired" }]),
  };
}

export function validateRegisterForm(payload: {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  return {
    username: runRules(payload.username, [
      { check: isNotEmpty, message: "usernameRequired" },
      { check: (v) => minLength(v, 3), message: "usernameMin" },
      { check: (v) => v.trim().length <= 50, message: "usernameMax" },
    ]),
    email: runRules(payload.email, [
      { check: isNotEmpty, message: "emailRequired" },
      { check: isEmail, message: "emailInvalid" },
    ]),
    password: runRules(payload.password, [
      { check: isNotEmpty, message: "newPasswordRequired" },
      { check: (v) => v.length >= 8, message: "passwordMin" },
      { check: isStrongPassword, message: "passwordStrength" },
    ]),
    confirmPassword: runRules(payload.confirmPassword, [
      { check: isNotEmpty, message: "confirmRequired" },
      { check: (v) => v === payload.password, message: "passwordMismatch" },
    ]),
  };
}

export const isNotEmpty = (v: string) => v.trim().length > 0;

export const minLength = (v: string, min: number) => v.trim().length >= min;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Misma regla que el backend: mayúscula, minúscula y número. */
export const isStrongPassword = (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v);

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
      { check: isNotEmpty, message: "Ingresá tu email." },
      { check: isEmail, message: "El email no es válido." },
    ]),
    password: runRules(payload.password, [{ check: isNotEmpty, message: "Ingresá tu contraseña." }]),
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
      { check: isNotEmpty, message: "Elegí un nombre de usuario." },
      { check: (v) => minLength(v, 3), message: "Usá al menos 3 caracteres." },
      { check: (v) => v.trim().length <= 50, message: "Usá como máximo 50 caracteres." },
    ]),
    email: runRules(payload.email, [
      { check: isNotEmpty, message: "Ingresá tu email." },
      { check: isEmail, message: "El email no es válido." },
    ]),
    password: runRules(payload.password, [
      { check: isNotEmpty, message: "Elegí una contraseña." },
      { check: (v) => v.length >= 8, message: "Usá al menos 8 caracteres." },
      { check: isStrongPassword, message: "Incluí mayúsculas, minúsculas y números." },
    ]),
    confirmPassword: runRules(payload.confirmPassword, [
      { check: isNotEmpty, message: "Repetí la contraseña." },
      { check: (v) => v === payload.password, message: "Las contraseñas no coinciden." },
    ]),
  };
}

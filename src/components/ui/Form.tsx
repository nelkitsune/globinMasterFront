import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

const controlBase =
  "w-full rounded-[var(--radius-control)] border bg-vellum px-3 text-ink placeholder:text-ink-faint " +
  "transition-colors duration-150 focus:outline-none focus:border-moss-500 focus:ring-2 focus:ring-moss-200 " +
  "disabled:bg-parchment disabled:text-ink-faint";

const controlState = (invalid?: boolean) =>
  invalid ? "border-blood focus:border-blood focus:ring-blood-soft" : "border-line-strong";

type FieldProps = {
  label: string;
  /** Texto corto debajo del control (límites: mínimo, máximo, formato). */
  hint?: ReactNode;
  /** Explicación de qué va en el campo, en un botón «ⓘ» junto a la etiqueta. */
  info?: ReactNode;
  error?: string | null;
  required?: boolean;
  /** Oculta la etiqueta visualmente (sigue disponible para lectores de pantalla). */
  hideLabel?: boolean;
  className?: string;
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
};

/** Etiqueta + control + ayuda/error con los atributos de accesibilidad conectados. */
export function Field({ label, hint, info, error, required, hideLabel, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {info && !hideLabel ? (
        // El ⓘ va fuera del <label>: tocarlo no tiene que enfocar el campo.
        <div className="flex items-center gap-1">
          <label id={`${id}-label`} htmlFor={id} className="text-sm font-semibold text-ink">
            {label}
            {required ? <span className="ml-0.5 text-blood" aria-hidden="true">*</span> : null}
          </label>
          <InfoTip labelId={`${id}-label`}>{info}</InfoTip>
        </div>
      ) : (
        <label htmlFor={id} className={cn("text-sm font-semibold text-ink", hideLabel && "sr-only")}>
          {label}
          {required ? <span className="ml-0.5 text-blood" aria-hidden="true">*</span> : null}
        </label>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={errorId} className="text-sm text-blood">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(controlBase, controlState(invalid), "h-10", className)}
      {...rest}
    />
  );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ invalid, className, rows = 4, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(controlBase, controlState(invalid), "py-2 leading-relaxed", className)}
      {...rest}
    />
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ invalid, className, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(controlBase, controlState(invalid), "h-10 pr-8", className)}
      {...rest}
    >
      {children}
    </select>
  );
});

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode; description?: ReactNode };

export function Checkbox({ label, description, className, id, ...rest }: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4.5 w-4.5 shrink-0 cursor-pointer rounded border-line-strong accent-moss-600"
        {...rest}
      />
      <label htmlFor={inputId} className="cursor-pointer text-sm">
        <span className="font-medium text-ink">{label}</span>
        {description ? <span className="block text-ink-faint">{description}</span> : null}
      </label>
    </div>
  );
}

/** Buscador con ícono, usado en listados. */
export function SearchInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative", className)}>
      <svg
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.35-4.35" />
      </svg>
      <input type="search" className={cn(controlBase, "border-line-strong h-10 pl-9")} {...rest} />
    </div>
  );
}

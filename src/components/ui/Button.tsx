import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";
import { Spinner } from "./Feedback";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "dangerText" | "subtle";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap rounded-[var(--radius-control)] " +
  "transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed select-none";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-moss-600 text-vellum hover:bg-moss-700 active:bg-moss-800",
  secondary: "bg-paper text-ink border border-line-strong hover:bg-moss-50 hover:border-moss-400",
  ghost: "text-ink-soft hover:bg-moss-50 hover:text-ink",
  subtle: "bg-moss-50 text-moss-800 hover:bg-moss-100",
  danger: "bg-blood text-vellum hover:bg-blood-deep",
  /** Quitar o borrar dentro de una lista: rojo sin fondo, para no competir con la acción principal. */
  dangerText: "text-blood hover:bg-blood-soft",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-[0.95rem]",
  lg: "h-12 px-6 text-base",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  children?: ReactNode;
};

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    loading?: boolean;
    loadingText?: string;
  };

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  loadingText,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const iconSize = size === "sm" ? 16 : 18;
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, size, className)}
      {...rest}
    >
      {loading ? <Spinner size={iconSize} /> : icon ? <Icon name={icon} size={iconSize} /> : null}
      {loading && loadingText ? loadingText : children}
      {!loading && iconRight ? <Icon name={iconRight} size={iconSize} /> : null}
    </button>
  );
}

type ButtonLinkProps = CommonProps & ComponentProps<typeof Link>;

/** Enlace con la apariencia de un botón (navegación, no acciones). */
export function ButtonLink({ variant = "primary", size = "md", icon, iconRight, className, children, ...rest }: ButtonLinkProps) {
  const iconSize = size === "sm" ? 16 : 18;
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {icon ? <Icon name={icon} size={iconSize} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={iconSize} /> : null}
    </Link>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  label: string;
  variant?: "ghost" | "danger" | "secondary";
  size?: "sm" | "md";
};

/** Botón cuadrado solo con ícono. label se usa como nombre accesible y tooltip. */
export function IconButton({ icon, label, variant = "ghost", size = "md", className, type = "button", ...rest }: IconButtonProps) {
  const styles = {
    ghost: "text-ink-soft hover:bg-moss-50 hover:text-ink",
    secondary: "border border-line-strong bg-paper text-ink hover:bg-moss-50",
    danger: "text-blood hover:bg-blood-soft",
  }[variant];
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--radius-control)] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        styles,
        className
      )}
      {...rest}
    >
      <Icon name={icon} size={size === "sm" ? 16 : 18} />
    </button>
  );
}

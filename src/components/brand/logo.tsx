import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * PuntoCash logotype — manual §2 "Logotipo".
 *
 *   Isotipo    Pin de ubicación en dorado.
 *   Wordmark   "PUNTO CASH", contraste entre navy/blanco y dorado según fondo.
 *   Variantes  Fondo oscuro · fondo claro · monocromática.
 *
 * The wordmark is set in Montserrat Bold, as on the approved brand sheet. The
 * mark is drawn as a single evenodd path so the counter stays transparent and
 * reads correctly on navy, white and cream alike.
 */

type LogoVariant = "onLight" | "onDark" | "mono";
type LogoSize = "sm" | "md" | "lg" | "xl" | "2xl";

const sizes = {
  sm: { mark: "h-5", word: "text-[0.9375rem]", gap: "gap-2" },
  md: { mark: "h-7", word: "text-[1.25rem]", gap: "gap-2.5" },
  lg: { mark: "h-10", word: "text-[1.75rem]", gap: "gap-3.5" },
  /* Full brand presence — sign-in and other full-screen brand surfaces (§7). */
  xl: { mark: "h-16", word: "text-[2.5rem]", gap: "gap-4" },
  /* Lead brand surface: the sign-in panel, where the logo is the subject. */
  "2xl": {
    mark: "h-19",
    word: "text-[2.9375rem]",
   
    gap: "gap-5",
  },
} as const satisfies Record<
  LogoSize,
  { mark: string; word: string; gap: string }
>;

const wordmarkColors = {
  onLight: { punto: "text-navy", cash: "text-gold" },
  onDark: { punto: "text-white", cash: "text-gold" },
  mono: { punto: "text-current", cash: "text-current" },
} as const satisfies Record<LogoVariant, { punto: string; cash: string }>;

/** The isotype on its own — for tight spaces (§2 "Tamaño mínimo"). */
export function LogoMark({
  className,
  variant = "onLight",
}: {
  className?: string;
  variant?: LogoVariant;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 32"
      fill="none"
      aria-hidden="true"
      className={cn("w-auto shrink-0", variant === "mono" ? "text-current" : "text-gold", className)}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 0C5.373 0 0 5.373 0 12c0 8.4 10.02 18.62 11.29 19.88a1 1 0 0 0 1.42 0C13.98 30.62 24 20.4 24 12 24 5.373 18.627 0 12 0Zm0 16.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Z"
        fill="currentColor"
      />
    </svg>
  );
}

export interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  className?: string;
}

export function Logo({
  variant = "onLight",
  size = "md",
  className,
}: LogoProps): React.JSX.Element {
  const s = sizes[size];
  const c = wordmarkColors[variant];

  return (
    <span className={cn("inline-flex items-center", s.gap, className)}>
      <LogoMark variant={variant} className={s.mark} />

      <span className={cn("font-bold leading-none tracking-[-0.01em]", s.word)}>
        <span className={c.punto}>PUNTO</span>
        <span className={c.cash}> CASH</span>
      </span>
    </span>
  );
}

"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * PuntoCash Input — manual §15 "Inputs, selectores y formularios".
 *
 *   Estándar   48px alto, fondo blanco, borde gris claro, radio 8px, label encima.
 *   Importe    56-64px cuando el monto sea el dato principal de la pantalla.
 *   Focus      Borde navy claramente visible; no depender sólo de una sombra.
 *   Error      Borde rojo + mensaje textual específico.
 */
export const inputVariants = cva(
  /* Borde, foco, error, deshabilitado y solo lectura: `.pc-campo` (globals.css). */
  ["pc-campo w-full text-body placeholder:text-text-secondary"],
  {
    variants: {
      size: {
        md: "h-control px-4",
        /* 56px — amount input (§15 "Input de importe"). */
        lg: "h-control-lg px-4 text-amount font-semibold",
        /* 64px — when the amount is the screen's headline figure. */
        xl: "h-control-xl px-5 text-amount font-semibold",
      },
      invalid: {
        true: "pc-campo--error",
        false: "",
      },
      /* Right-align figures so decimals line up (§15 / §17). */
      numeric: {
        true: "pc-numeric text-right",
        false: "",
      },
    },
    defaultVariants: {
      size: "md",
      invalid: false,
      numeric: false,
    },
  },
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "prefix">,
    VariantProps<typeof inputVariants> {
  /** Persistent unit shown inside the field, e.g. a currency code. */
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, size, invalid, numeric, prefix, suffix, ...props },
  ref,
) {
  const affixed = Boolean(prefix || suffix);

  const field = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        affixed
          ? /* La caja la pinta el envoltorio; aquí solo va el texto. */
            [
              "h-full w-full min-w-0 bg-transparent outline-none focus-visible:outline-none",
              "text-body placeholder:text-text-secondary disabled:cursor-not-allowed",
              size === "lg" || size === "xl" ? "text-amount font-semibold" : undefined,
              numeric ? "pc-numeric text-right" : undefined,
            ]
          : inputVariants({ size, invalid, numeric }),
        className,
      )}
      {...props}
    />
  );

  if (!affixed) return field;

  /* Currency stays visible as a prefix or suffix — never hidden in a
     placeholder (§15 "Formularios financieros"). */
  return (
    <div
      className={cn(
        inputVariants({ size, invalid }),
        "flex items-center gap-3 px-4",
        className,
      )}
    >
      {prefix ? (
        <span className="shrink-0 text-label font-medium text-text-secondary">{prefix}</span>
      ) : null}
      {field}
      {suffix ? (
        <span className="shrink-0 text-label font-medium text-text-secondary">{suffix}</span>
      ) : null}
    </div>
  );
});

export { Input };

"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";

import { formatIsoDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { inputVariants } from "./input";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** «05/12/2026» o «2026-12-05» → «2026-12-05»; `null` si no es una fecha que exista. */
export function leerFecha(texto: string): string | null {
  const t = texto.trim();
  const m = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$/.exec(t);
  const iso = ISO.test(t) ? t : m ? `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}` : null;
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

/** Pone las barras mientras se escribe: «0512» → «05/12». Borrar no las repone. */
function conBarras(nuevo: string, anterior: string): string {
  if (ISO.test(nuevo.trim())) return formatIsoDate(nuevo.trim());
  if (nuevo.length <= anterior.length || !/^[\d/]*$/.test(nuevo)) return nuevo;
  if (/^\d{1,2}\/(\d{1,2}(\/\d{0,4})?)?$/.test(nuevo)) return nuevo;
  const n = nuevo.replace(/\D/g, "").slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join("/");
}

/**
 * Campo de fecha (§22): se escribe y se lee siempre DD/MM/AAAA, con calendario.
 *
 * No es un `<input type="date">` a la vista porque ese lo escribe el navegador
 * en su propio idioma: en un equipo en inglés, el 5 de diciembre sale
 * «12/05/2026» y se lee como 12 de mayo. El nativo sigue debajo, sin verse,
 * para abrir su calendario y para enviar la fecha en un formulario.
 *
 * Hacia fuera la fecha es siempre `AAAA-MM-DD`, o vacía.
 */
export function CampoFecha({
  value,
  defaultValue = "",
  onChange,
  name,
  min,
  max,
  disabled,
  readOnly,
  invalid,
  className,
  "aria-describedby": descrito,
  ...aria
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (iso: string) => void;
  name?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}): React.JSX.Element {
  const [propio, setPropio] = React.useState(defaultValue);
  const iso = value ?? propio;
  const [texto, setTexto] = React.useState(iso ? formatIsoDate(iso) : "");
  const [malEscrita, setMalEscrita] = React.useState(false);
  const [visto, setVisto] = React.useState(iso);
  const nativo = React.useRef<HTMLInputElement>(null);
  const idError = React.useId();

  /* La fecha cambió desde fuera (un atajo, «Limpiar filtros»). */
  if (iso !== visto) {
    setVisto(iso);
    setTexto(iso ? formatIsoDate(iso) : "");
    setMalEscrita(false);
  }

  const elegir = (nueva: string) => {
    setVisto(nueva);
    setPropio(nueva);
    if (nueva !== iso) onChange?.(nueva);
  };

  const escribir = (t: string) => {
    const conFormato = conBarras(t, texto);
    setTexto(conFormato);
    const leida = conFormato.trim() === "" ? "" : leerFecha(conFormato);
    if (leida !== null) {
      setMalEscrita(false);
      const campo = nativo.current;
      if (name && campo && campo.value !== leida) {
        /* Dentro de un formulario, el cambio lo cuenta el campo que lleva el
           nombre y la fecha: quien escuche el formulario ya la encuentra ahí. */
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, leida);
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      } else elegir(leida);
    }
  };

  const conError = invalid || malEscrita;
  return (
    <span className={cn("flex w-full flex-col gap-2", className)}>
      <span className="relative block">
        <input
          {...aria}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="DD/MM/AAAA"
          value={texto}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={conError || undefined}
          aria-describedby={[malEscrita ? idError : null, descrito].filter(Boolean).join(" ") || undefined}
          onChange={(e) => escribir(e.target.value)}
          onBlur={() => {
            const leida = texto.trim() === "" ? "" : leerFecha(texto);
            setMalEscrita(leida === null);
            if (leida) setTexto(formatIsoDate(leida));
          }}
          className={cn(inputVariants({ invalid: conError }), "pc-numeric", !readOnly && "pr-12")}
        />
        {readOnly ? null : (
          <button
            type="button"
            aria-label="Abrir el calendario"
            disabled={disabled}
            onClick={() => nativo.current?.showPicker?.()}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-control text-text-secondary outline-none hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed"
          >
            <CalendarDays className="size-5" aria-hidden="true" />
          </button>
        )}
        <input
          ref={nativo}
          type="date"
          name={name}
          tabIndex={-1}
          aria-hidden="true"
          value={iso}
          min={min}
          max={max}
          disabled={disabled}
          onChange={(e) => {
            if (e.target.value !== leerFecha(texto)) setTexto(e.target.value ? formatIsoDate(e.target.value) : "");
            setMalEscrita(false);
            elegir(e.target.value);
          }}
          className="pointer-events-none absolute bottom-0 right-0 h-full w-11 opacity-0"
        />
      </span>
      {malEscrita ? (
        <span id={idError} role="alert" className="text-caption font-normal text-error-foreground">
          Escribe la fecha así: 05/12/2026.
        </span>
      ) : null}
    </span>
  );
}

/** Los atajos de un rango (§22). El que está puesto queda marcado. */
export function AtajosDeFecha({
  desde,
  hasta,
  hoy,
  disabled,
  onElegir,
}: {
  desde: string;
  hasta: string;
  hoy: string;
  disabled?: boolean;
  onElegir: (desde: string, hasta: string) => void;
}): React.JSX.Element {
  const hace6 = new Date(`${hoy}T00:00:00Z`);
  hace6.setUTCDate(hace6.getUTCDate() - 6);
  const atajos = [
    ["Hoy", hoy],
    ["Últimos 7 días", hace6.toISOString().slice(0, 10)],
    ["Este mes", `${hoy.slice(0, 8)}01`],
  ] as const;
  return (
    <div role="group" aria-label="Atajos de fecha" className="flex flex-wrap gap-2">
      {atajos.map(([nombre, d]) => {
        const puesto = desde === d && hasta === hoy;
        return (
          <button
            key={nombre}
            type="button"
            aria-pressed={puesto}
            disabled={disabled}
            onClick={() => onElegir(d, hoy)}
            className={cn(
              "h-control-sm rounded-pill border px-4 text-label outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed",
              puesto
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-text-primary hover:border-border-navy",
            )}
          >
            {nombre}
          </button>
        );
      })}
    </div>
  );
}

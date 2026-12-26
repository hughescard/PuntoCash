"use client";

import * as React from "react";

import { Pagination } from "@/components/patterns/pagination";
import { cn } from "@/lib/utils";

export const FILAS_POR_PAGINA = [25, 50, 100] as const;

/**
 * Las filas de la página actual. `firma` resume los filtros y el orden: al
 * cambiar, se vuelve a la primera página; cambiar de página no los toca.
 */
export function usePaginacion<T>(filas: readonly T[], firma: string) {
  const [porPagina, setPorPagina] = React.useState<number>(FILAS_POR_PAGINA[0]);
  const [en, setEn] = React.useState({ firma, pagina: 1 });
  const paginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const pagina = en.firma === firma ? Math.min(en.pagina, paginas) : 1;
  const inicio = (pagina - 1) * porPagina;
  return {
    filas: filas.slice(inicio, inicio + porPagina),
    pie: {
      total: filas.length,
      inicio,
      porPagina,
      pagina,
      paginas,
      irA: (p: number) => setEn({ firma, pagina: p }),
      /* La primera fila que se veía sigue a la vista al cambiar el tamaño. */
      cambiarTamano: (n: number) => {
        setPorPagina(n);
        setEn({ firma, pagina: Math.floor(inicio / n) + 1 });
      },
    },
  };
}

/** «1–25 de 340 operaciones», cuántas por página y las páginas. */
export function PieDeLista({
  pie,
  nombre,
  totalArriba = false,
  className,
}: {
  pie: ReturnType<typeof usePaginacion>["pie"];
  /** En singular y en plural: «operación», «operaciones». */
  nombre: readonly [string, string];
  /** La lista ya dice cuántas hay encima: el pie sale solo si hay páginas. */
  totalArriba?: boolean;
  className?: string;
}): React.JSX.Element | null {
  const id = React.useId();
  const raiz = React.useRef<HTMLDivElement>(null);
  if (pie.total === 0 || (totalArriba && pie.total <= FILAS_POR_PAGINA[0])) return null;
  return (
    <div ref={raiz} className={cn("mt-4 flex flex-col items-center gap-4 lg:flex-row lg:justify-between", className)}>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <p className="text-body-sm text-text-secondary" aria-live="polite">
          <span className="pc-numeric font-medium text-text-primary">
            {pie.inicio + 1}–{Math.min(pie.inicio + pie.porPagina, pie.total)}
          </span>{" "}
          de <span className="pc-numeric font-medium text-text-primary">{pie.total}</span> {nombre[pie.total === 1 ? 0 : 1]}
        </p>
        {/* Si todo cabe en la página más corta, no hay nada que elegir. */}
        {pie.total > FILAS_POR_PAGINA[0] ? (
          <span className="flex items-center gap-2">
            <label htmlFor={id} className="text-body-sm text-text-secondary">
              Filas por página
            </label>
            <select
              id={id}
              value={pie.porPagina}
              onChange={(e) => pie.cambiarTamano(Number(e.target.value))}
              className="pc-campo h-control-sm px-3 text-body-sm"
            >
              {FILAS_POR_PAGINA.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </span>
        ) : null}
      </div>
      <Pagination
        page={pie.pagina}
        totalPages={pie.paginas}
        onPageChange={(p) => {
          pie.irA(p);
          /* La página nueva se lee desde arriba, no desde el pie. */
          raiz.current?.previousElementSibling?.scrollIntoView({ block: "start" });
        }}
      />
    </div>
  );
}

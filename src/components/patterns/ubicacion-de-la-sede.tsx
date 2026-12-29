import Link from "next/link";
import type { Route } from "next";
import { ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui";
import { enlaceDeMapa, textoDeUbicacion, type Ubicacion } from "@/features/geography/ubicacion";
import { cn } from "@/lib/utils";

/**
 * «Ubicación en el mapa» en la ficha de una sede, en Super Admin y en Admin
 * de sede: las coordenadas y un enlace para comprobarlas en un mapa público.
 *
 * Una sede anterior a este campo sale «Sin marcar». Si quien la ve puede
 * editar su dirección, el aviso lleva a Editar datos, donde se marca.
 */
export function UbicacionDeLaSede({
  ubicacion,
  editar,
  etiquetaClassName,
}: {
  ubicacion?: Ubicacion | undefined;
  /** Dónde se marca, si quien mira puede hacerlo. */
  editar?: string | undefined;
  etiquetaClassName?: string;
}): React.JSX.Element {
  return (
    <div className="min-w-0">
      <dt className={cn("text-caption uppercase text-text-secondary", etiquetaClassName)}>Ubicación en el mapa</dt>
      <dd className="mt-1 flex flex-wrap items-center gap-x-3 text-body text-text-primary">
        {ubicacion ? (
          <>
            <span className="pc-numeric">{textoDeUbicacion(ubicacion)}</span>
            <a
              href={enlaceDeMapa(ubicacion)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4"
            >
              Ver en el mapa
              <ArrowUpRight className="size-4" aria-hidden="true" />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          </>
        ) : (
          <>
            <Badge variant="warning">Sin marcar</Badge>
            {editar ? (
              <Link
                href={editar as Route}
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
              >
                Marcarla en el mapa
              </Link>
            ) : null}
          </>
        )}
      </dd>
    </div>
  );
}

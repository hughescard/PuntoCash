"use client";

import * as React from "react";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui";
import { useVistaDeCaja } from "@/features/worker/caja-context";
import type { OperationRecord } from "@/features/operations/operations-history";
import { comprobanteDeOperacion, tieneComprobante, type DatosDeSede } from "./comprobante";
import { ComprobanteParaImprimir } from "./comprobante-termico";

/** La sede de la caja, tal como encabeza el comprobante. */
export function useSedeDelComprobante(): DatosDeSede {
  const { sede } = useVistaDeCaja();
  return { nombre: sede.nombre, direccion: sede.direccion, localidad: sede.localidad, telefono: sede.telefono };
}

/**
 * «Imprimir comprobante» para una operación registrada, con el papel que
 * imprime. Desde el resultado de un flujo se pasa el código: la operación se
 * busca en la caja, que se recarga al registrarla, para que el papel salga del
 * mismo registro que el detalle. Hasta que llega, el botón espera.
 */
export function ImprimirComprobante({
  operacion,
  codigo,
  variant = "secondary",
}: {
  operacion?: OperationRecord;
  codigo?: string;
  variant?: "primary" | "secondary";
}): React.JSX.Element {
  const vista = useVistaDeCaja();
  const sede = useSedeDelComprobante();
  const op = operacion ?? vista.operaciones.find((o) => o.codigo === codigo);
  const comprobante = React.useMemo(() => (op && tieneComprobante(op) ? comprobanteDeOperacion(op) : null), [op]);

  return (
    <>
      <Button variant={variant} disabled={!comprobante} onClick={() => window.print()}>
        <Printer aria-hidden="true" />
        {comprobante ? "Imprimir comprobante" : "Preparando comprobante…"}
      </Button>
      {comprobante ? <ComprobanteParaImprimir comprobante={comprobante} sede={sede} /> : null}
    </>
  );
}

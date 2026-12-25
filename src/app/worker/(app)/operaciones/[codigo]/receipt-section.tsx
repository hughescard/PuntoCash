"use client";

import * as React from "react";
import { FileText } from "lucide-react";

import { Card, CardContent } from "@/components/ui";
import type { OperationRecord } from "@/features/operations/operations-history";
import { ImprimirComprobante } from "../../_comprobante/imprimir-comprobante";
import { tieneComprobante } from "../../_comprobante/comprobante";

/**
 * "Comprobante" — the receipt strip at the foot of the detail screen.
 *
 * There is deliberately no "Descargar comprobante" action: nothing in the
 * product produces a downloadable artifact. The paper is the 58 mm thermal
 * comprobante (`_comprobante/`), built from the same record as the result
 * screen, so reprinting from here gives the same two copies (FR-PRINT-1).
 */
export function ReceiptSection({
  operation,
  description = "Se generó el comprobante de la operación.",
}: {
  operation: OperationRecord;
  /** Overridable wording; the default is what every existing detail shows. */
  description?: string;
}): React.JSX.Element {
  const conComprobante = tieneComprobante(operation);
  return (
    <>
      <Card className="print:hidden">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary"
            >
              <FileText className="size-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="text-card-title text-text-primary">Comprobante</p>
              <p className="text-body-sm text-text-secondary">
                {conComprobante ? description : "Solo las operaciones completadas tienen comprobante."}
              </p>
            </div>
          </div>

          {conComprobante ? <ImprimirComprobante operacion={operation} variant="primary" /> : null}
        </CardContent>
      </Card>
    </>
  );
}

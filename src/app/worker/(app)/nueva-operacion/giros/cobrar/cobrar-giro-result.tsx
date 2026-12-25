"use client";

import * as React from "react";
import Link from "next/link";
import { Check, FileText } from "lucide-react";

import { Button, Card, CardContent } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { MoneyWithFlag, currencyLabel } from "./cobrar-giro-parts";
import type { GiroPayoutCompleted } from "./confirm-payout";
import { liquidacionComoLineas } from "../../liquidacion";
import { entregadoAlCliente, difiereDeLoDebido } from "@/features/operations/entregado";
import { ImprimirComprobante } from "../../../_comprobante/imprimir-comprobante";

/** Step 4 — Giro entregado correctamente. */
export function GiroPayoutResult({ completed }: { completed: GiroPayoutCompleted }): React.JSX.Element {
  const currency = currencyLabel(completed.payoutCurrency);
  const debido = { amount: completed.payoutAmount, currency: completed.payoutCurrency };

  return (
    <>
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center print:hidden">
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-pill bg-success text-surface"
        >
          <Check className="size-8" strokeWidth={3} />
        </span>

        <h1 className="mt-5 text-screen-title text-text-primary">Giro entregado correctamente</h1>
        <p className="mt-2 text-body text-text-secondary">
          El giro ha sido completado y entregado al beneficiario.
        </p>

        <Card className="mt-8 w-full">
          <CardContent className="pt-6">
            <dl className="flex flex-col">
              <SummaryRow label="Código del giro" value={completed.giroCode} strong />
              <SummaryRow label="Beneficiario" value={completed.beneficiaryName} />
              <SummaryRow label="Documento de identidad" value={completed.beneficiaryIdentification} />
              {difiereDeLoDebido(debido, completed.liquidacion) ? (
                <SummaryRow label="Importe del giro" value={<MoneyWithFlag amount={completed.payoutAmount} currency={completed.payoutCurrency} />} />
              ) : null}
              <SummaryRow
                label="Importe entregado"
                value={
                  <span className="flex flex-wrap items-center gap-2">
                    {entregadoAlCliente(debido, completed.liquidacion).map((m, i) => (
                      <React.Fragment key={m.currency}>
                        {i > 0 ? <span className="text-text-secondary">+</span> : null}
                        <MoneyWithFlag amount={m.amount} currency={m.currency} />
                      </React.Fragment>
                    ))}
                  </span>
                }
              />
              <SummaryRow label="Moneda" value={currency} />
              {liquidacionComoLineas(completed.liquidacion).map((l) => (
                <SummaryRow key={l.etiqueta} label={l.etiqueta} value={l.valor} />
              ))}
              <SummaryRow label="Caja" value={completed.caja} />
              <SummaryRow label="Trabajador" value={completed.worker} />
              <SummaryRow label="Fecha y hora" value={formatDateTime(new Date(completed.completedAt))} />
            </dl>
          </CardContent>
        </Card>

        <p className="mt-5 max-w-xl text-center text-body-sm text-text-secondary">
          El giro fue entregado correctamente y registrado en PuntoCash.
        </p>

        <div className="pc-botonera mt-7 sm:justify-center">
          <ImprimirComprobante codigo={completed.operationCode} />
          <Button asChild>
            <Link href="/worker/operaciones">
              <FileText aria-hidden="true" />
              Ir a Operaciones
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}


function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 last:border-b-0">
      <dt className="text-body-sm text-text-secondary">{label}</dt>
      <dd
        className={
          strong
            ? "pc-numeric text-body-sm font-bold text-text-primary"
            : "pc-numeric text-body-sm font-semibold text-text-primary"
        }
      >
        {value}
      </dd>
    </div>
  );
}

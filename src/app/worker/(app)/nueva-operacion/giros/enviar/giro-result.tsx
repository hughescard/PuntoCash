"use client";

import * as React from "react";
import Link from "next/link";
import { CircleCheck, FileText } from "lucide-react";

import { Button, Card, CardContent } from "@/components/ui";
import { CurrencyFlag } from "@/components/patterns/currency-flag";
import { formatDateTime, formatMoney } from "@/lib/format";
import { findCajaCurrency } from "@/features/caja/caja-data";
import { senderFullName, type BeneficiaryValues, type SenderValues } from "./giro-types";
import { useCaja } from "@/features/caja/use-caja";
import type { OperationLiquidation, TarifaDelGiro } from "@/features/operations/operations-history";
import { desgloseDeTarifa } from "./cotizacion-de-giro";
import { liquidacionComoLineas } from "../../liquidacion";
import { ImprimirComprobante } from "../../../_comprobante/imprimir-comprobante";

/** "🇨🇺 500.00 CUP" — the approved amount treatment for Importe. */
function MoneyWithFlag({ amount, currency }: { amount: number; currency: string }) {
  return (
    <span className="flex items-center gap-2 pc-numeric">
      <CurrencyFlag currency={currency} />
      {formatMoney({ amount, currency })}
    </span>
  );
}

/** Everything the Result screen needs — frozen at confirmation time. The paper comes from the operation record (`_comprobante/`). */
export interface GiroCompleted {
  operationCode: string;
  giroCode: string;
  giroReference?: string;
  sender: SenderValues;
  beneficiary: BeneficiaryValues;
  senderCurrency: string;
  /** Lo que recibe el beneficiario. */
  deliveryAmount: number;
  /** La tarifa cobrada; `tarifa.total` es lo que entregó el cliente. */
  tarifa: TarifaDelGiro;
  /** ISO datetime, captured only at the moment confirmation succeeded. */
  completedAt: string;
  /** El vuelto: consta en el comprobante. */
  liquidacion?: OperationLiquidation;
}

/** Step 4 — Success. */
export function GiroResult({ completed }: { completed: GiroCompleted }): React.JSX.Element {
  const CAJA_SUMMARY = useCaja().summary;
  const currencyEntry = findCajaCurrency(completed.senderCurrency);
  const currencyLabel = currencyEntry ? `${currencyEntry.code} · ${currencyEntry.name}` : completed.senderCurrency;

  return (
    <>
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center print:hidden">
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-pill border-2 border-success text-success"
        >
          <CircleCheck className="size-8" />
        </span>

        <h1 className="mt-5 text-screen-title text-text-primary">Giro registrado correctamente</h1>
        <p className="mt-2 text-body text-text-secondary">
          La operación fue creada y registrada en PuntoCash.
        </p>

        <Card className="mt-8 w-full">
          <CardContent className="grid grid-cols-1 gap-x-8 gap-y-0 pt-6 sm:grid-cols-2">
            <SummaryRow label="Código de operación" value={completed.operationCode} />
            <SummaryRow label="Código del giro" value={completed.giroCode} strong />
            <SummaryRow label="Remitente" value={senderFullName(completed.sender)} />
            <SummaryRow label="Beneficiario" value={completed.beneficiary.receiverName} />
            <SummaryRow label="Carné del beneficiario" value={completed.beneficiary.receiverIdentification} />
            <SummaryRow
              label="Recibe el beneficiario"
              value={<MoneyWithFlag amount={completed.deliveryAmount} currency={completed.senderCurrency} />}
            />
            <SummaryRow
              label="Tarifa"
              value={formatMoney({ amount: completed.tarifa.cobrada, currency: completed.senderCurrency })}
              {...(completed.tarifa.porcentaje > 0 ? { detail: desgloseDeTarifa(completed.tarifa, completed.senderCurrency) } : {})}
            />
            <SummaryRow
              label="Total cobrado"
              value={formatMoney({ amount: completed.tarifa.total, currency: completed.senderCurrency })}
              strong
            />
            <SummaryRow label="Moneda" value={currencyLabel} />
            {liquidacionComoLineas(completed.liquidacion).map((l) => (
              <SummaryRow key={l.etiqueta} label={l.etiqueta} value={l.valor} />
            ))}
            <SummaryRow label="Método de entrega" value="Recogida" />
            <SummaryRow label="Caja" value={CAJA_SUMMARY.register} />
            <SummaryRow label="Trabajador" value={CAJA_SUMMARY.worker} />
            <SummaryRow label="Fecha y hora" value={formatDateTime(new Date(completed.completedAt))} />
          </CardContent>
        </Card>

        <p className="mt-5 max-w-xl text-center text-body-sm text-text-secondary">
          El giro fue registrado correctamente y ya puede ser gestionado para su pago al
          beneficiario.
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
  detail,
  strong = false,
}: {
  label: string;
  value: React.ReactNode;
  /** Una segunda línea, más discreta: el desglose de la tarifa. */
  detail?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 sm:odd:pr-4 sm:even:pl-4">
      <dt className="text-body-sm text-text-secondary">{label}</dt>
      <dd className={strong ? "pc-numeric text-right text-body-sm font-bold text-text-primary" : "pc-numeric text-right text-body-sm font-semibold text-text-primary"}>
        {value}
        {detail ? <span className="block text-caption font-normal text-text-secondary">{detail}</span> : null}
      </dd>
    </div>
  );
}

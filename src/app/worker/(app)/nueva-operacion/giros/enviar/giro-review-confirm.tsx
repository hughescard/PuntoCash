"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, CircleCheck, ClipboardList, CreditCard, Send, UserRound } from "lucide-react";

import { Alert, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { CurrencyFlag } from "@/components/patterns/currency-flag";
import { formatIsoDate, formatMoney } from "@/lib/format";
import { documentTypeShortLabel, nationalityText, SIN_DATO } from "@/features/customers/customers";
import { findCajaCurrency } from "@/features/caja/caja-data";
import { senderFullName, type GiroDraft } from "./giro-types";
import { municipalityLabel, provinceLabel } from "./giro-validation";
import { useCaja } from "@/features/caja/use-caja";
import { BilletesDelMovimiento } from "@/components/patterns/billetes-del-movimiento";
import { restar } from "@/features/caja/billetes";
import type { EfectivoRegistrado } from "@/features/network/caja-operativa";
import type { Denominacion } from "@/features/caja/billetes";
import { desgloseDeTarifa } from "./cotizacion-de-giro";

/** Lo que cuesta el giro, en las mismas líneas en revisión y confirmación: llega, tarifa, total y, si sobra, lo que se devuelve. */
function lineasDeImporte(draft: GiroDraft): (readonly [string, React.ReactNode])[] {
  const m = (amount: number) => formatMoney({ amount, currency: draft.senderCurrency });
  return [
    ["Recibe el beneficiario", <MoneyWithFlag key="giro" amount={draft.deliveryAmount} currency={draft.senderCurrency} />],
    [
      "Tarifa",
      <span key="tarifa" className="pc-numeric">
        {m(draft.tarifa.cobrada)}
        {draft.tarifa.porcentaje > 0 ? (
          <span className="block text-caption font-normal text-text-secondary">{desgloseDeTarifa(draft.tarifa, draft.senderCurrency)}</span>
        ) : null}
      </span>,
    ],
    ["Total a cobrar", <span key="total" className="pc-numeric text-body font-bold">{m(draft.tarifa.total)}</span>],
    ...(draft.vuelto > 0
      ? ([
          [
            "Se le devuelve",
            <span key="vuelto" className="pc-numeric">
              {m(draft.vuelto)}
              {draft.siguiente ? (
                <span className="block text-caption font-normal text-text-secondary">
                  Entrega {m(draft.entrega)}; con un giro de {m(draft.siguiente.giro)} tendría que entregar {m(draft.siguiente.total)}.
                </span>
              ) : null}
            </span>,
          ],
        ] as const)
      : []),
  ];
}

/** "🇨🇺 500.00 CUP" — the approved amount treatment for Importe (a)/(a entregar). */
function MoneyWithFlag({ amount, currency }: { amount: number; currency: string }) {
  return (
    <span className="flex items-center gap-2 pc-numeric">
      <CurrencyFlag currency={currency} />
      {formatMoney({ amount, currency })}
    </span>
  );
}

/* -------------------------------------------------------------------------
 * Step 2 — Revisar giro
 * ---------------------------------------------------------------------- */

export function GiroReview({
  draft,
  worker,
  onBack,
  onCancel,
  onContinue,
}: {
  draft: GiroDraft;
  worker: string;
  onBack: () => void;
  onCancel: () => void;
  onContinue: () => void;
}): React.JSX.Element {
  const CAJA_SUMMARY = useCaja().summary;
  const currencyEntry = findCajaCurrency(draft.senderCurrency);
  const currencyLabel = currencyEntry ? `${currencyEntry.code} · ${currencyEntry.name}` : draft.senderCurrency;

  return (
    <div className="flex flex-col gap-6">
      <StepBackLink label="Volver a Giros" onClick={onBack} />

      <div>
        <h1 className="text-screen-title text-text-primary">Revisar giro</h1>
        <p className="mt-2 max-w-2xl text-body text-text-secondary">
          Verifica la información antes de confirmar el envío.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 wide:grid-cols-2">
        <SectionCard title="Datos del remitente" icon={UserRound}>
          <Rows
            rows={[
              ["Nombre completo", senderFullName(draft.sender)],
              ["Documento", `${documentTypeShortLabel(draft.sender.documentType)} · ${draft.sender.documentNumber}`],
              ["Fecha de nacimiento", draft.sender.birthDate ? formatIsoDate(draft.sender.birthDate) : SIN_DATO],
              ["Teléfono", draft.sender.phone],
              ["Nacionalidad", nationalityText(draft.sender.nationality)],
            ]}
          />
        </SectionCard>

        <SectionCard title="Beneficiario" icon={UserRound}>
          <Rows
            rows={[
              ["Nombre", draft.beneficiary.receiverName],
              ["Carné de identidad", draft.beneficiary.receiverIdentification],
              ["Teléfono", draft.beneficiary.receiverPhone],
              ["Correo electrónico", draft.beneficiary.receiverEmail || "—"],
              ["Dirección", draft.beneficiary.receiverAddress],
              [
                "Provincia / Municipio",
                `${provinceLabel(draft.beneficiary.receiverProvince)} / ${municipalityLabel(draft.beneficiary.receiverProvince, draft.beneficiary.receiverMunicipality)}`,
              ],
            ]}
          />
        </SectionCard>

        <SectionCard title="Datos del giro" icon={Send}>
          <Rows
            rows={[
              ["Método de entrega", "Recogida"],
              ["Moneda", currencyLabel],
              ["Qué dijo el cliente", draft.tarifa.forma === "llegar" ? "Que llegue un importe" : "Enviar un importe"],
              ...lineasDeImporte(draft),
            ]}
          />
        </SectionCard>

        <SectionCard title="Caja" icon={CreditCard}>
          <Rows
            rows={[
              ["Caja", CAJA_SUMMARY.register],
              ["Trabajador", worker],
              ["Impacto en caja", "Entrada de efectivo"],
            ]}
          />
        </SectionCard>
      </div>

      <Alert variant="warning" title="Verificación de datos">
        Confirma que la información del remitente y del beneficiario sea correcta antes de
        registrar el giro.
      </Alert>

      <div className="pc-botonera sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={onContinue}>
          Continuar a confirmar
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Step 3 — Confirmar envío
 * ---------------------------------------------------------------------- */

export function GiroConfirmation({
  draft,
  efectivo,
  tipos,
  submitting,
  error,
  onBack,
  onCancel,
  onConfirm,
}: {
  draft: GiroDraft;
  efectivo: EfectivoRegistrado | null;
  tipos: Readonly<Record<string, readonly Denominacion[]>>;
  submitting: boolean;
  error?: string;
  onBack: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}): React.JSX.Element {
  const CAJA_SUMMARY = useCaja().summary;
  const currencyEntry = findCajaCurrency(draft.senderCurrency);
  const currencyLabel = currencyEntry ? `${currencyEntry.code} · ${currencyEntry.name}` : draft.senderCurrency;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <StepBackLink label="Volver a Revisar giro" onClick={onBack} />

      <div>
        <h1 className="text-screen-title text-text-primary">Confirmar envío de giro</h1>
        <p className="mt-2 text-body text-text-secondary">Confirma el registro del giro en el sistema.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumen de confirmación</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-x-8 gap-y-0 pt-0 sm:grid-cols-2">
          <ConfirmRow label="Remitente" value={senderFullName(draft.sender)} />
          <ConfirmRow label="Beneficiario" value={draft.beneficiary.receiverName} />
          <ConfirmRow label="Carné del beneficiario" value={draft.beneficiary.receiverIdentification} />
          <ConfirmRow
            label="Provincia / Municipio"
            value={`${provinceLabel(draft.beneficiary.receiverProvince)} / ${municipalityLabel(draft.beneficiary.receiverProvince, draft.beneficiary.receiverMunicipality)}`}
          />
          <ConfirmRow label="Método de entrega" value="Recogida" />
          <ConfirmRow label="Moneda" value={currencyLabel} />
          <ConfirmRow label="Caja" value={CAJA_SUMMARY.register} />
          {lineasDeImporte(draft).map(([label, value]) => (
            <ConfirmRow key={label} label={label} value={value} />
          ))}
        </CardContent>
      </Card>

      {efectivo?.paga ? (
        <Card>
          <CardHeader>
            <CardTitle>Billetes que da el cliente</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <BilletesDelMovimiento
              billetes={restar(efectivo.paga, efectivo.vuelto ?? {})}
              currency={draft.senderCurrency}
              tipos={tipos[draft.senderCurrency] ?? []}
              nombre={`${draft.senderCurrency} que entran`}
              leyenda="En positivo lo que da el cliente; en negativo el vuelto."
            />
            {efectivo.vueltoCup ? (
              <BilletesDelMovimiento
                billetes={restar({}, efectivo.vueltoCup)}
                currency="CUP"
                tipos={tipos["CUP"] ?? []}
                nombre="CUP que salen como vuelto"
                leyenda="Parte del vuelto va en CUP porque la caja no tiene billetes para darlo entero."
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Alert variant="warning" title="Acción irreversible">
        Confirma esta operación solo cuando hayas recibido el efectivo y verificado los datos del
        giro. La operación quedará registrada en el sistema.
      </Alert>

      {error ? <Alert variant="error" title={error} /> : null}

      <div className="pc-botonera sm:justify-end">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="button" loading={submitting} onClick={onConfirm}>
          {submitting ? null : <CircleCheck aria-hidden="true" />}
          {submitting ? "Confirmando…" : "Confirmar envío"}
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
 * Shared bits
 * ---------------------------------------------------------------------- */

function StepBackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="pc-toque inline-flex w-fit items-center gap-2 rounded-control text-label font-medium text-text-secondary transition-colors hover:text-text-primary outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof ClipboardList;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary"
          >
            <Icon className="size-[18px]" />
          </span>
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function Rows({ rows }: { rows: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-b-0 last:pb-0">
          {/* La etiqueta es corta y no se parte; el dato sí, si es largo (una dirección, un correo). */}
          <dt className="shrink-0 text-body-sm text-text-secondary">{label}</dt>
          <dd className="min-w-0 text-right text-body-sm font-medium [overflow-wrap:anywhere] text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ConfirmRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5">
      <dt className="shrink-0 text-body-sm text-text-secondary">{label}</dt>
      <dd className="min-w-0 text-right text-body-sm font-semibold [overflow-wrap:anywhere] text-text-primary">{value}</dd>
    </div>
  );
}

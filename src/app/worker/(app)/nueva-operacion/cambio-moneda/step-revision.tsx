"use client";

import * as React from "react";
import {
  ArrowRightLeft,
  Calendar,
  FileText,
  Phone,
  UserRound,
  Wallet,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { CurrencyFlag } from "@/components/patterns/currency-flag";
import { cn } from "@/lib/utils";
import { formatIsoDate, formatMoney } from "@/lib/format";
import { findCurrency, type ExchangeQuote } from "@/features/exchange/quote";
import {
  customerFullName,
  customerInitials,
  documentTypeShortLabel,
  nationalityText,
  SIN_DATO,
  type Customer,
} from "@/features/customers/customers";
import { formatAppliedRate } from "./exchange-summary";
import { BilletesDelMovimiento } from "@/components/patterns/billetes-del-movimiento";
import { restar, totalDe, type Denominacion } from "@/features/caja/billetes";
import type { EfectivoRegistrado } from "@/features/network/caja-operativa";

function CardGlyph({ icon: Icon }: { icon: typeof Wallet }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary"
    >
      <Icon className="size-[18px]" />
    </span>
  );
}

/**
 * The financial review. This screen is the confirmation checkpoint — there is
 * deliberately no extra modal after it (§18).
 */
export function StepRevision({
  quote,
  customer,
  worker,
  register,
  efectivo = null,
  denominaciones = {},
}: {
  quote: ExchangeQuote;
  customer: Customer;
  worker: string;
  register: string;
  /** Los billetes que el trabajador marcó en el paso anterior. */
  efectivo?: EfectivoRegistrado | null;
  denominaciones?: Readonly<Record<string, readonly Denominacion[]>>;
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[19rem_minmax(0,1fr)_20rem]">
      {/* ---------------- Client + operation metadata ---------------- */}
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <CardGlyph icon={UserRound} />
              <CardTitle>Cliente</CardTitle>
            </div>
          </CardHeader>

          <CardContent>
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-pill bg-info-subtle text-body font-semibold text-info-foreground"
              >
                {customerInitials(customer)}
              </span>
              <div className="min-w-0">
                <p className="text-card-title text-text-primary">
                  {customerFullName(customer)}
                </p>
                <p className="pc-numeric mt-0.5 text-body-sm text-text-secondary">
                  {documentTypeShortLabel(customer.documentType)} ·{" "}
                  {customer.documentNumber}
                </p>
                <p className="text-body-sm text-text-secondary">
                  Nacionalidad: {nationalityText(customer.nationality)}
                </p>
              </div>
            </div>

            <dl className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              <MetaRow
                icon={Phone}
                label="Teléfono"
                value={customer.phone}
                numeric
              />
              <MetaRow
                icon={Calendar}
                label="Fecha de nacimiento"
                value={customer.birthDate ? formatIsoDate(customer.birthDate) : SIN_DATO}
              />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <CardGlyph icon={FileText} />
              <CardTitle>Operación</CardTitle>
            </div>
          </CardHeader>

          {/* No operation code yet: it is allocated when the operation is
              actually confirmed, so a cancelled flow burns no identifier (§16). */}
          <CardContent className="flex flex-col gap-3">
            <LabelledValue label="Trabajador" value={worker} />
            <LabelledValue label="Caja" value={register} />
          </CardContent>
        </Card>
      </div>

      {/* ---------------- Exchange summary ---------------- */}
      <div className="flex min-w-0 flex-col gap-6 self-start">
        <Card>
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <CardGlyph icon={ArrowRightLeft} />
              <CardTitle>Resumen del cambio</CardTitle>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-5">
            <ReviewAmount
              label="Cliente entrega"
              amount={quote.sourceAmount}
              currency={quote.sourceCurrency}
            />
            <hr className="border-t border-dashed border-border" />
            <ClienteRecibe quote={quote} efectivo={efectivo} />
            <hr className="border-t border-dashed border-border" />
            <div className="flex flex-col gap-1">
              <span className="text-caption text-text-secondary">
                Tasa aplicada
              </span>
              <span className="pc-numeric text-section-title text-text-primary">
                {formatAppliedRate(quote)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ---------------- Efecto en la caja ----------------
          Worker opera a ciegas (decisión del 6/11/2026): ni disponible antes
          ni después. Lo que entra y lo que sale sí, porque es la operación. */}
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <CardGlyph icon={Wallet} />
              <CardTitle>Movimientos de caja</CardTitle>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            <LabelledValue label="Caja" value={register} />
            <hr className="border-t border-dashed border-border" />
            <MovimientosDeCaja quote={quote} efectivo={efectivo} />
            <p className="text-caption text-text-secondary">
              Si al confirmar la caja ya no tuviera estos billetes, se dirá y la
              operación no se registrará.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Los billetes, a todo el ancho: en la columna central no cabían las tablas. */}
      {efectivo ? (
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex min-w-0 items-center gap-3">
              <CardGlyph icon={Wallet} />
              <CardTitle>Billetes de la operación</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <h4 className="text-body font-semibold text-text-primary">
              {quote.sourceCurrency} que entran
            </h4>
            <BilletesDelMovimiento
              billetes={restar(efectivo.paga, efectivo.vuelto)}
              currency={quote.sourceCurrency}
              tipos={denominaciones[quote.sourceCurrency] ?? []}
              nombre={`${quote.sourceCurrency} que entran`}
              leyenda="En positivo lo que da el cliente; en negativo el vuelto."
            />
            {efectivo.vueltoCup ? (
              <>
                <h4 className="text-body font-semibold text-text-primary">CUP que salen como vuelto</h4>
                <BilletesDelMovimiento
                  billetes={restar({}, efectivo.vueltoCup)}
                  currency="CUP"
                  tipos={denominaciones["CUP"] ?? []}
                  nombre="CUP que salen como vuelto"
                />
              </>
            ) : null}
            <h4 className="text-body font-semibold text-text-primary">
              {quote.destinationCurrency} que salen
            </h4>
            <BilletesDelMovimiento
              billetes={restar({}, efectivo.entrega)}
              currency={quote.destinationCurrency}
              tipos={denominaciones[quote.destinationCurrency] ?? []}
              nombre={`${quote.destinationCurrency} que salen`}
            />
            {efectivo.entregaCup ? (
              <>
                <h4 className="text-body font-semibold text-text-primary">
                  CUP que salen
                </h4>
                <BilletesDelMovimiento
                  billetes={restar({}, efectivo.entregaCup)}
                  currency="CUP"
                  tipos={denominaciones["CUP"] ?? []}
                  nombre="CUP que salen"
                />
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

/**
 * Lo que el cliente se lleva de verdad: los billetes de la entrega y, si una
 * parte se paga en CUP, esa parte (12/11/2026). Si no coincide con lo que da
 * la tasa —por redondeo o por el pago en CUP— se dice cuánto daba la tasa.
 */
function ClienteRecibe({ quote, efectivo }: { quote: ExchangeQuote; efectivo: EfectivoRegistrado | null }) {
  if (!efectivo) {
    return <ReviewAmount label="Cliente recibe" amount={quote.destinationAmount} currency={quote.destinationCurrency} />;
  }
  const enMoneda = totalDe(efectivo.entrega);
  const enCup = efectivo.entregaCup ? totalDe(efectivo.entregaCup) : 0;
  const difiere = enCup > 0 || Math.abs(enMoneda - quote.destinationAmount) >= 0.005;
  return (
    <div className="flex flex-col gap-3">
      {enMoneda > 0 || enCup === 0 ? (
        <ReviewAmount label="Cliente recibe" amount={enMoneda} currency={quote.destinationCurrency} />
      ) : null}
      {enCup > 0 ? (
        <ReviewAmount label={enMoneda > 0 ? "Y, por falta de billetes, en CUP" : "Cliente recibe, en CUP"} amount={enCup} currency="CUP" />
      ) : null}
      {difiere ? (
        <p className="text-caption text-text-secondary">
          Según la tasa le corresponden {formatMoney({ amount: quote.destinationAmount, currency: quote.destinationCurrency })}.
        </p>
      ) : null}
    </div>
  );
}

function ReviewAmount({
  label,
  amount,
  currency,
}: {
  label: string;
  amount: number;
  currency: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="flex items-center gap-2.5">
        <CurrencyFlag currency={currency} />
        <span className="pc-numeric text-amount text-text-primary">
          {formatMoney({ amount, currency })}
        </span>
        <span className="ml-auto truncate text-caption text-text-secondary">
          {findCurrency(currency)?.name}
        </span>
      </span>
    </div>
  );
}

/**
 * Lo que entra y sale de la caja. Con los billetes marcados, sale de ellos:
 * lo que entra es lo que dio el cliente menos el vuelto en su moneda, y la
 * entrega es la que se da de verdad, sin el redondeo. El vuelto en CUP y el
 * pago en CUP salen aparte (8/12/2026).
 */
function MovimientosDeCaja({ quote, efectivo }: { quote: ExchangeQuote; efectivo: EfectivoRegistrado | null }) {
  const entra = efectivo?.paga ? totalDe(restar(efectivo.paga, efectivo.vuelto ?? {})) : quote.sourceAmount;
  const entrega = efectivo?.entrega ? totalDe(efectivo.entrega) : quote.destinationAmount;
  const entregaCup = efectivo?.entregaCup ? totalDe(efectivo.entregaCup) : 0;
  const vueltoCup = efectivo?.vueltoCup ? totalDe(efectivo.vueltoCup) : 0;
  const lineas: { label: string; amount: number; currency: string }[] = [];
  if (entrega > 0 || entregaCup === 0) lineas.push({ label: "Sale de caja (entrega al cliente)", amount: entrega, currency: quote.destinationCurrency });
  if (entregaCup > 0) lineas.push({ label: "Sale de caja (entrega en CUP por falta de billetes)", amount: entregaCup, currency: "CUP" });
  if (vueltoCup > 0) lineas.push({ label: "Sale de caja (vuelto en CUP)", amount: vueltoCup, currency: "CUP" });
  return (
    <>
      <CashLine label="Entra en caja" amount={entra} currency={quote.sourceCurrency} />
      {lineas.map((l) => (
        <React.Fragment key={l.label}>
          <hr className="border-t border-dashed border-border" />
          <CashLine label={l.label} amount={l.amount} currency={l.currency} direction="out" />
        </React.Fragment>
      ))}
    </>
  );
}

function CashLine({
  label,
  amount,
  currency,
  direction,
  tone,
}: {
  label: string;
  amount: number;
  currency: string;
  /** Outgoing cash is signed, so direction survives without colour (§20). */
  direction?: "out";
  tone?: "success" | "error";
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption text-text-secondary">{label}</span>
      <span
        className={cn(
          "pc-numeric text-body font-semibold",
          direction === "out" && "text-error-foreground",
          tone === "success" && "text-success-foreground",
          tone === "error" && "text-error-foreground",
          !direction && !tone && "text-text-primary",
        )}
      >
        {direction === "out" ? "− " : ""}
        {formatMoney({ amount: Math.abs(amount), currency })}
      </span>
    </div>
  );
}

function LabelledValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="text-body font-semibold text-text-primary">{value}</span>
    </div>
  );
}

function MetaRow({
  icon: Icon,
  label,
  value,
  numeric = false,
}: {
  icon: typeof Phone;
  label: string;
  value: string;
  numeric?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="flex items-center gap-2 text-body-sm text-text-secondary">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd
        className={cn(
          "text-body-sm text-text-primary",
          numeric && "pc-numeric",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

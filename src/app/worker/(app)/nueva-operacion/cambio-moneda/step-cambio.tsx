"use client";

import * as React from "react";
import {
  ArrowDownToLine,
  ArrowRightLeft,
  ArrowUpFromLine,
  Info,
} from "lucide-react";

import {
  Alert,
  Card,
  CardContent,
  Field,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  fieldAria,
  type FieldSpec,
} from "@/components/ui";
import { CurrencyFlag } from "@/components/patterns/currency-flag";
import { formatAmount, formatMoney, parseAmountInput } from "@/lib/format";
import type { Cotizacion } from "@/features/exchange/cotizacion";
import { cn } from "@/lib/utils";
import { findCurrency, type ExchangeQuote } from "@/features/exchange/quote";
import { ExchangeSummaryCard, formatAppliedRate } from "./exchange-summary";
import type { ModoDeCambio } from "./flow-state";

const SOURCE_CURRENCY: FieldSpec = { id: "moneda-origen", label: "Moneda origen" };
const SOURCE_AMOUNT: FieldSpec = { id: "monto-entregar", label: "Monto a entregar" };
const SOURCE_AMOUNT_CALC: FieldSpec = { id: "monto-entregar", label: "Monto a entregar (calculado)" };
const DEST_AMOUNT_INPUT: FieldSpec = { id: "monto-recibir", label: "Monto a recibir" };
const DEST_CURRENCY: FieldSpec = { id: "moneda-destino", label: "Moneda destino" };
const DEST_AMOUNT: FieldSpec = { id: "monto-recibir", label: "Monto a recibir (calculado)" };

/** Options carry flag, code and name; the code and name are authoritative. */
function CurrencyOptions({ monedas }: { monedas: readonly string[] }) {
  return (
    <SelectContent>
      {monedas.map((code) => (
        <SelectItem key={code} value={code}>
          <span className="flex items-center gap-2">
            <CurrencyFlag currency={code} />
            {code} — {findCurrency(code)?.name ?? code}
          </span>
        </SelectItem>
      ))}
    </SelectContent>
  );
}

function tituloSinTasa(monedas: readonly string[]): string {
  return monedas.length === 1
    ? `${monedas[0]} no se puede cambiar en este servicio`
    : "Hay monedas de tu caja que no se pueden cambiar";
}

/** "CAD", "CAD y JPY", "CAD, JPY y CHF" — en español, no con comas sueltas. */
function listar(monedas: readonly string[]): string {
  if (monedas.length <= 1) return monedas[0] ?? "";
  return `${monedas.slice(0, -1).join(", ")} y ${monedas[monedas.length - 1]}`;
}

/**
 * «Recibir un importe» cuando lo que tendría que entregar el cliente no se
 * cobra en billetes: la cifra exacta, la moneda más pequeña y las cifras
 * cercanas que la caja puede servir, calculadas por el servidor (PUNTOCASH-328).
 */
export interface AjusteParaRecibir {
  exacto: Cotizacion;
  paso: number;
  estado:
    | { tipo: "cargando" }
    | { tipo: "error" }
    | { tipo: "listo"; opciones: readonly { lado: "arriba" | "abajo"; cotizacion: Cotizacion; servible: boolean }[] };
  /** El importe de origen de la opción elegida, o null. */
  elegida: number | null;
  onElegir: (sourceAmount: number) => void;
}

export interface StepCambioProps {
  /**
   * Monedas habilitadas en la caja que este servicio **no** puede cambiar,
   * porque PuntoCash no tiene definida una tasa para ellas.
   *
   * No es un estado raro: la lista de monedas de una sede es «lo que un
   * trabajador puede tener en su caja» y **no depende** del servicio de Cambio
   * de moneda (Admin FRD **FR-AD-MON-2**, **FR-AD-MON-5**), porque una remesa y
   * un giro también se pagan en una moneda. Los **pares** con tasa son otro
   * objeto, de §13, y solo existen donde PuntoCash tiene un rango.
   *
   * Lo que no vale es omitirlas del selector sin decir nada: quien tiene saldo
   * en CAD y no lo encuentra aquí no puede saber si es un fallo o una regla.
   */
  monedasSinTasa: readonly string[];
  /** Las monedas de la caja que se pueden cambiar con las tasas en vigor de la sede. */
  monedasCambiables: readonly string[];
  sourceCurrency: string;
  destinationCurrency: string;
  amountInput: string;
  /** «Cambiar X» o «Recibir Y» (decisión del 9/11/2026). */
  modo: ModoDeCambio;
  onModoChange: (modo: ModoDeCambio) => void;
  quote: ExchangeQuote | null;
  /** Solo en «Recibir un importe» cuando hay que elegir una cifra cobrable. */
  ajuste?: AjusteParaRecibir;
  amountError: string | undefined;
  onSourceCurrencyChange: (currency: string) => void;
  onDestinationCurrencyChange: (currency: string) => void;
  onAmountChange: (value: string) => void;
  onSwap: () => void;
}

export function StepCambio({
  sourceCurrency,
  destinationCurrency,
  amountInput,
  modo,
  onModoChange,
  quote,
  ajuste,
  amountError,
  monedasSinTasa,
  monedasCambiables,
  onSourceCurrencyChange,
  onDestinationCurrencyChange,
  onAmountChange,
  onSwap,
}: StepCambioProps): React.JSX.Element {
  /** Reformats to the canonical es-ES figure once the worker leaves the field. */
  function normalizeAmountOnBlur() {
    const parsed = parseAmountInput(amountInput);
    if (parsed !== null && parsed > 0) onAmountChange(formatAmount(parsed));
  }

  return (
    <div className="flex flex-col gap-6">
      {monedasSinTasa.length > 0 ? (
        <Alert variant="info" title={tituloSinTasa(monedasSinTasa)}>
          PuntoCash no tiene una tasa definida para {listar(monedasSinTasa)}, así que no{" "}
          {monedasSinTasa.length === 1 ? "aparece" : "aparecen"} en estos selectores. Puedes seguir
          usándol{monedasSinTasa.length === 1 ? "a" : "as"} en remesas y giros; para cambiarl
          {monedasSinTasa.length === 1 ? "a" : "as"}, el administrador de tu sede tiene que definir
          el par en su panel.
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardContent className="pt-6">
            <fieldset className="mb-6">
              <legend className="mb-2 text-label text-text-primary">Qué dice el cliente</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { valor: "cambiar", titulo: "Cambiar un importe", detalle: "Dice cuánto quiere cambiar." },
                    { valor: "recibir", titulo: "Recibir un importe", detalle: "Dice cuánto quiere recibir." },
                  ] as const
                ).map((o) => (
                  <label
                    key={o.valor}
                    className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                      modo === o.valor ? "border-primary bg-primary-subtle" : "border-border bg-surface hover:border-border-navy"
                    }`}
                  >
                    <input
                      type="radio"
                      name="modo-de-cambio"
                      value={o.valor}
                      checked={modo === o.valor}
                      onChange={() => onModoChange(o.valor)}
                      className="mt-1 size-4 accent-primary"
                    />
                    <span>
                      <span className="block text-body-sm font-semibold text-text-primary">{o.titulo}</span>
                      <span className="block text-caption text-text-secondary">{o.detalle}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
              {/* ---- Cliente entrega ---- */}
              <div className="flex flex-col gap-4">
                <SideHeading icon={ArrowDownToLine} label="Cliente entrega" />

                <Field {...SOURCE_CURRENCY}>
                  <Select value={sourceCurrency} onValueChange={onSourceCurrencyChange}>
                    <SelectTrigger {...fieldAria(SOURCE_CURRENCY)}>
                      <SelectValue />
                    </SelectTrigger>
                    <CurrencyOptions monedas={monedasCambiables} />
                  </Select>
                </Field>

                {modo === "cambiar" ? (
                  <Field {...SOURCE_AMOUNT} error={amountError}>
                    <Input
                      {...fieldAria({ ...SOURCE_AMOUNT, error: amountError })}
                      value={amountInput}
                      onChange={(event) => onAmountChange(event.target.value)}
                      onBlur={normalizeAmountOnBlur}
                      invalid={Boolean(amountError)}
                      inputMode="decimal"
                      autoComplete="off"
                      numeric
                      className="text-left"
                      suffix={<CurrencySuffix code={sourceCurrency} />}
                    />
                  </Field>
                ) : (
                  <Field {...SOURCE_AMOUNT_CALC}>
                    <Input
                      {...fieldAria(SOURCE_AMOUNT_CALC)}
                      readOnly
                      tabIndex={-1}
                      value={quote ? formatAmount(quote.sourceAmount) : "—"}
                      numeric
                      className="text-left"
                      suffix={<CurrencySuffix code={sourceCurrency} />}
                    />
                  </Field>
                )}
              </div>

              {/* ---- Swap ---- */}
              <div className="flex justify-center md:pt-20">
                <button
                  type="button"
                  onClick={onSwap}
                  aria-label={`Intercambiar monedas: ${destinationCurrency} pasa a origen y ${sourceCurrency} a destino`}
                  className="grid size-11 shrink-0 place-items-center rounded-control border border-border bg-surface text-primary transition-colors duration-(--duration-fast) ease-(--ease-standard) hover:border-border-navy hover:bg-primary-subtle outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ArrowRightLeft className="size-[18px]" aria-hidden="true" />
                </button>
              </div>

              {/* ---- Cliente recibe ---- */}
              <div className="flex flex-col gap-4">
                <SideHeading icon={ArrowUpFromLine} label="Cliente recibe" />

                <Field {...DEST_CURRENCY}>
                  <Select value={destinationCurrency} onValueChange={onDestinationCurrencyChange}>
                    <SelectTrigger {...fieldAria(DEST_CURRENCY)}>
                      <SelectValue />
                    </SelectTrigger>
                    <CurrencyOptions monedas={monedasCambiables} />
                  </Select>
                </Field>

                {modo === "recibir" ? (
                  <Field {...DEST_AMOUNT_INPUT} error={amountError}>
                    <Input
                      {...fieldAria({ ...DEST_AMOUNT_INPUT, error: amountError })}
                      value={amountInput}
                      onChange={(event) => onAmountChange(event.target.value)}
                      onBlur={normalizeAmountOnBlur}
                      invalid={Boolean(amountError)}
                      inputMode="decimal"
                      autoComplete="off"
                      numeric
                      className="text-left"
                      suffix={<CurrencySuffix code={destinationCurrency} />}
                    />
                  </Field>
                ) : (
                  /* Calculated: shown as read-only text in a field, never editable. */
                  <Field {...DEST_AMOUNT}>
                    <Input
                      {...fieldAria(DEST_AMOUNT)}
                      readOnly
                      tabIndex={-1}
                      value={quote ? formatAmount(quote.destinationAmount) : "—"}
                      numeric
                      className="text-left"
                      suffix={<CurrencySuffix code={destinationCurrency} />}
                    />
                  </Field>
                )}
              </div>
            </div>

            {/* ---- Applied rate ---- */}
            <div className="mt-6 flex flex-col items-center gap-2">
              <span className="flex items-center gap-1.5 text-label text-text-secondary">
                Tasa aplicada
                <Info className="size-3.5" aria-hidden="true" />
              </span>
              <p className="w-full rounded-control border border-border bg-surface-subtle py-3 text-center">
                <span className="pc-numeric text-section-title text-text-primary">
                  {quote ? formatAppliedRate(quote) : "—"}
                </span>
              </p>
            </div>
            {ajuste ? <ElegirCifra ajuste={ajuste} /> : null}
          </CardContent>
        </Card>

        <ExchangeSummaryCard quote={quote} className="self-start" />
      </div>
    </div>
  );
}

/** Currency segment inside an amount field, divided as in the reference. */
function CurrencySuffix({ code }: { code: string }) {
  return <span className="border-l border-border py-2 pl-3">{code}</span>;
}

function SideHeading({ icon: Icon, label }: { icon: typeof ArrowDownToLine; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-subtle text-primary"
      >
        <Icon className="size-[18px]" />
      </span>
      <h2 className="text-card-title text-text-primary">{label}</h2>
    </div>
  );
}

/**
 * El aviso de «Recibir un importe» que no se cobra exacto, con las cifras
 * cercanas que la caja puede servir. Hasta elegir una no se puede continuar.
 */
function ElegirCifra({ ajuste }: { ajuste: AjusteParaRecibir }) {
  const { exacto, paso, estado, elegida, onElegir } = ajuste;
  const origen = exacto.sourceCurrency;
  const destino = exacto.destinationCurrency;
  const titulo = `No se pueden cobrar ${formatMoney({ amount: exacto.sourceAmount, currency: origen })} exactos`;
  const porQue = `La moneda más pequeña de ${origen} es de ${formatMoney({ amount: paso, currency: origen })}.`;

  if (estado.tipo === "cargando") {
    return (
      <Alert variant="warning" title={titulo} className="mt-6">
        <p className="text-body-sm">{porQue} Buscando las cifras que la caja puede servir…</p>
      </Alert>
    );
  }
  if (estado.tipo === "error") {
    return (
      <Alert variant="error" title={titulo} className="mt-6">
        <p className="text-body-sm">{porQue} No se pudo comprobar qué cifras puede servir la caja. Vuelve a escribir el importe para intentarlo de nuevo.</p>
      </Alert>
    );
  }
  const servibles = estado.opciones.filter((o) => o.servible);
  if (servibles.length === 0) {
    const cifras = estado.opciones.map((o) => formatMoney({ amount: o.cotizacion.sourceAmount, currency: origen })).join(" ni ");
    return (
      <Alert variant="error" title="La caja no puede servir este cambio" className="mt-6">
        <p className="text-body-sm">
          {porQue} {cifras ? `Con el efectivo que hay ahora no se puede pagar ni ${cifras}.` : "No hay ninguna cifra cercana que se pueda cobrar."} No se registra nada: prueba
          con otro importe.
        </p>
      </Alert>
    );
  }
  return (
    <Alert variant="warning" title={titulo} className="mt-6">
      <p className="text-body-sm">{porQue} Elige con el cliente una de estas cifras:</p>
      <div role="radiogroup" aria-label="Cifra que entrega el cliente" className="mt-3 flex flex-col gap-2 sm:flex-row">
        {servibles.map((o) => {
          const activa = elegida === o.cotizacion.sourceAmount;
          const pedido = exacto.destinationAmount;
          const diferencia = Math.abs(o.cotizacion.destinationAmount - pedido);
          return (
            <button
              key={o.lado}
              type="button"
              role="radio"
              aria-checked={activa}
              onClick={() => onElegir(o.cotizacion.sourceAmount)}
              className={cn(
                "flex min-h-11 flex-1 flex-col items-start gap-0.5 rounded-control border px-4 py-2.5 text-left outline-none transition-colors duration-(--duration-fast) ease-(--ease-standard) focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary",
                activa ? "border-border-navy bg-primary-subtle" : "border-border bg-surface hover:border-border-navy",
              )}
            >
              <span className="pc-numeric text-body font-semibold text-text-primary">
                Entrega {formatMoney({ amount: o.cotizacion.sourceAmount, currency: origen })} y recibe{" "}
                {formatMoney({ amount: o.cotizacion.destinationAmount, currency: destino })}
              </span>
              <span className="text-caption text-text-secondary">
                {diferencia < 0.005
                  ? "Justo lo que pidió"
                  : `${formatMoney({ amount: diferencia, currency: destino })} ${o.lado === "arriba" ? "más" : "menos"} de lo que pidió`}
              </span>
            </button>
          );
        })}
      </div>
    </Alert>
  );
}

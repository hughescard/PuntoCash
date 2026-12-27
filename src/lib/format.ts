/**
 * Formatting helpers for financial data — manual §12 "Importes" and §17 "Números".
 *
 *   · "Utilizar separadores de miles y decimales consistentes según la
 *      configuración regional."
 *   · "Nunca depender sólo del color para comunicar el signo o el estado."
 *
 * Every amount rendered in PuntoCash should go through these helpers so the
 * separators, decimal places and alignment never drift between screens.
 */

/** Application locale, for dates and words. Spanish is the operational language of the product. */
export const LOCALE = "es-ES" as const;

/**
 * Cómo se escriben las cifras: coma para los miles y punto para los decimales
 * («1,250.00»), que es la convención de Cuba. Igual en pantallas, comprobantes
 * y reportes. El código de la moneda va detrás. Toda cifra pasa por este módulo.
 */
export const LOCALE_DE_CIFRAS = "es-CU" as const;

/** Currency codes stay visible next to the figure — never hidden (§15). */
export interface Money {
  /** Amount in major units. */
  amount: number;
  /** ISO 4217 code, e.g. "USD", "EUR". */
  currency: string;
}

/**
 * Formats an amount with grouped thousands and a fixed number of decimals.
 * Returns the figure only; render the currency code alongside it.
 */
export function formatAmount(amount: number, fractionDigits = 2): string {
  return new Intl.NumberFormat(LOCALE_DE_CIFRAS, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    useGrouping: true,
  }).format(amount);
}

/**
 * Una tasa tal como la exhibe el tablero de una sucursal: sin decimales
 * cuando no los tiene —«318», que es como se lee desde el otro lado de una
 * sala— y con los dos cuando sí, porque redondear «318.50» a «319» haría que
 * el tablero mostrara una cifra distinta de la que la sede cotiza (**A12**).
 */
export function cifraDeTablero(rate: number): string {
  return Number.isInteger(rate) ? formatAmount(rate, 0) : formatTasa(rate);
}

/** Una tasa se escribe con hasta 4 decimales, sin ceros de más: 318.50 · 318.525 · 0.0031. */
export const DECIMALES_DE_TASA = 4;

export function formatTasa(rate: number): string {
  return new Intl.NumberFormat(LOCALE_DE_CIFRAS, {
    minimumFractionDigits: 2,
    maximumFractionDigits: DECIMALES_DE_TASA,
    useGrouping: true,
  }).format(rate);
}

/** ¿Trae la cifra más decimales de los que admite una tasa? */
export function excedeDecimalesDeTasa(v: number): boolean {
  return Math.abs(Math.round(v * 1e4) / 1e4 - v) > 1e-9;
}

/** Formats an amount together with its currency code: "1,250.00 USD". */
export function formatMoney({ amount, currency }: Money, fractionDigits = 2): string {
  return `${formatAmount(amount, fractionDigits)} ${currency}`;
}

/**
 * Exchange rates need more precision than amounts, so they carry their own
 * formatter rather than reusing the 2-decimal money rule.
 */
export function formatRate(rate: number, fractionDigits = 4): string {
  return formatAmount(rate, fractionDigits);
}

/** La moneda del país. Toda tasa se cotiza contra ella; no hay pares cruzados. */
export const LOCAL_CURRENCY = "CUP";

/**
 * La tasa aplicada, tal como la cotiza la sede: la divisa contra el peso
 * cubano, con dos decimales — «1 USD = 326.00 CUP» — venda o compre.
 *
 * Es la misma cifra que el cliente acaba de leer en el tablero, así que puede
 * contrastarla. El inverso no sirve para eso: «1 CUP = 0.0031 USD», redondeado,
 * no reproduce el importe de la operación —45,640.00 CUP darían 141.48 USD y no
 * 140.00—, y nadie cotiza en diezmilésimas de dólar.
 *
 * `appliedRate` son unidades de destino por cada unidad de origen, que es como
 * lo guarda la operación.
 */
export function formatAppliedRateLine(
  sourceCurrency: string,
  destinationCurrency: string,
  appliedRate: number,
): string {
  const cupPerForeign =
    destinationCurrency === LOCAL_CURRENCY
      ? appliedRate
      : sourceCurrency === LOCAL_CURRENCY
        ? 1 / appliedRate
        : null;

  /* Entre dos divisas no hay una tasa contra el peso que enseñar: se dice la
     equivalencia que resulta de pivotar por el peso, «1 EUR = 1.0491 USD». */
  if (cupPerForeign === null || !Number.isFinite(cupPerForeign) || cupPerForeign <= 0) {
    return `1 ${sourceCurrency} = ${formatRate(appliedRate)} ${destinationCurrency}`;
  }

  const foreign =
    destinationCurrency === LOCAL_CURRENCY ? sourceCurrency : destinationCurrency;
  return `1 ${foreign} = ${formatTasa(cupPerForeign)} ${LOCAL_CURRENCY}`;
}

/**
 * Signed amount with an explicit "+"/"−" so direction survives without colour
 * (§12). The minus sign is U+2212, which aligns with tabular figures.
 */
export function formatSignedAmount(amount: number, fractionDigits = 2): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "−" : "";
  return `${sign}${formatAmount(Math.abs(amount), fractionDigits)}`;
}

/**
 * Parses an amount a worker typed, in either separator convention.
 *
 * PuntoCash writes "1,000.50" but a worker may type "1000,50" out of habit, and
 * silently reading that as one hundred thousand would be a serious error in a
 * cash terminal. So the LAST separator decides: if it is followed by one or two
 * digits it is the decimal mark, otherwise every separator is grouping.
 *
 *   "1,000.50" → 1000.5    "1000,50" → 1000.5
 *   "1,000"    → 1000      "1.000"   → 1000
 *
 * Returns `null` when the text is not a usable number, so callers decide what
 * to tell the worker rather than silently receiving NaN or 0.
 */
export function parseAmountInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^[\d.,\s]+$/.test(trimmed)) return null;

  const compact = trimmed.replace(/\s/g, "");
  const lastSeparator = Math.max(compact.lastIndexOf(","), compact.lastIndexOf("."));

  let normalized: string;
  if (lastSeparator === -1) {
    normalized = compact;
  } else {
    const decimals = compact.slice(lastSeparator + 1);
    normalized =
      decimals.length >= 1 && decimals.length <= 2 && /^\d+$/.test(decimals)
        ? `${compact.slice(0, lastSeparator).replace(/[.,]/g, "")}.${decimals}`
        : compact.replace(/[.,]/g, "");
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Lee la cifra que se teclea en un formulario de administración: tasas, rangos,
 * tarifas, porcentajes, denominaciones y límites de alerta. A diferencia de
 * `parseAmountInput`, admite más de dos decimales, porque una tasa los tiene.
 *
 *   · Con los dos separadores, el último es el decimal: «1,250.50» y «1.250,50».
 *   · Un punto solo es decimal: «318.525» → 318.525.
 *   · Una coma sola separa miles si deja grupos de tres —«1,250» → 1250— y es
 *     decimal si no: «318,5» → 318.5, «0,0031» → 0.0031.
 *
 * Lo vacío y lo que no es un número, `NaN`: quien llama decide qué decir.
 */
export function leerCifra(texto: string): number {
  const t = texto.trim().replace(/\s/g, "");
  if (!/^-?[\d.,]*\d[\d.,]*$/.test(t)) return Number.NaN;
  const enGrupos = (s: string, separador: "," | ".") =>
    new RegExp(`^-?[1-9]\\d{0,2}(\\${separador}\\d{3})+$`).test(s);

  const coma = t.lastIndexOf(",");
  const punto = t.lastIndexOf(".");
  if (coma >= 0 && punto >= 0) {
    const decimal = Math.max(coma, punto);
    const miles = decimal === coma ? "." : ",";
    const entera = t.slice(0, decimal);
    return enGrupos(entera, miles) ? Number(`${entera.replaceAll(miles, "")}.${t.slice(decimal + 1)}`) : Number.NaN;
  }
  if (coma >= 0) return enGrupos(t, ",") ? Number(t.replaceAll(",", "")) : Number(t.replace(",", "."));
  /* Varios puntos solo pueden ser miles: «1.250.000». */
  return t.indexOf(".") !== punto && enGrupos(t, ".") ? Number(t.replaceAll(".", "")) : Number(t);
}

/** Currency option label: "USD — Dólar estadounidense" (§15 "Moneda"). */
export function formatCurrencyOption(code: string, name: string): string {
  return `${code} — ${name}`;
}

/**
 * Date and time for financial operation records and tickets (§21).
 *
 * PuntoCash's canonical operation timestamp is "dd/MM/yyyy HH:mm" —
 * zero-padded day/month, four-digit year, 24-hour time. Es la única forma de
 * escribir una fecha en PuntoCash, sola o con su hora.
 * `Intl.DateTimeFormat`'s locale-driven "short" styles do not guarantee this
 * (es-ES renders a 2-digit year and a comma separator: "18/8/26, 12:13"), so
 * the parts are read individually and assembled explicitly instead.
 */
export function formatDateTime(value: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");

  const day = pad(value.getDate());
  const month = pad(value.getMonth() + 1);
  const year = value.getFullYear();
  const hours = pad(value.getHours());
  const minutes = pad(value.getMinutes());

  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/** «05/12/2026». */
export function formatDate(value: Date): string {
  return formatDateTime(value).slice(0, 10);
}

/** «14:05», 24 h. */
export function formatTime(value: Date): string {
  return formatDateTime(value).slice(11);
}

/**
 * Lo mismo en hora de Cuba, sea cual sea la zona del equipo que mira.
 * «05/12/2026 14:05».
 */
export function fechaYHoraEnCuba(value: Date): string {
  const partes = new Intl.DateTimeFormat("es-ES", {
    timeZone: "America/Havana",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const de = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${de("day")}/${de("month")}/${de("year")} ${de("hour")}:${de("minute")}`;
}

/**
 * Reads a calendar date ("1990-01-01") as that day in local time.
 *
 * `new Date("1990-01-01")` is parsed as UTC midnight, which in any negative
 * offset renders as the previous day — a date of birth would display as
 * 31/12/1989. Calendar dates carry no timezone, so they are built from parts.
 */
export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

/** Formats a stored calendar date without shifting it across a timezone. */
export function formatIsoDate(value: string): string {
  return formatDate(parseIsoDate(value));
}

/** Desde qué día (medianoche) entra cada opción. «Hoy» es el día de hoy, no las últimas 24 horas. */
export function inicioDelFiltro(filtro: string, ahora: Date): Date | null {
  const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (filtro === "hoy") return d;
  if (filtro === "7d") return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6);
  if (filtro === "30d") return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29);
  if (filtro === "mes") return new Date(d.getFullYear(), d.getMonth(), 1);
  return null;
}

import { formatAppliedRateLine, formatDateTime, formatMoney } from "@/lib/format";
import { documentTypeShortLabel } from "@/features/customers/customers";
import type { OperationRecord } from "@/features/operations/operations-history";
import { difiereDeLoDebido, entregadoAlCliente } from "@/features/operations/entregado";
import { liquidacionComoLineas } from "../nueva-operacion/liquidacion";

/**
 * EL COMPROBANTE DE UNA OPERACIÓN, como datos (FR-PRINT-1 a 8).
 *
 * Solo de una operación **completada**: el papel dice lo que el cliente se
 * llevó o pagó, y una rechazada o fallida no movió nada (`tieneComprobante`).
 *
 * Se arma siempre desde el registro de la operación, nunca desde el estado de
 * un flujo: así el resultado y el detalle imprimen el mismo papel. Lo pinta
 * `ComprobanteTermico`. Las etiquetas son cortas porque en el rollo de 58 mm
 * caben unos 32 caracteres por renglón.
 */

/** La cabecera: la sede donde se hizo la operación, bajo la marca PuntoCash. */
export interface DatosDeSede {
  nombre: string;
  direccion: string;
  localidad: string;
  telefono: string;
}

export interface Linea {
  etiqueta: string;
  valor: string;
}

export interface Persona {
  titulo: "Cliente" | "Beneficiario" | "Remitente";
  nombre: string;
  documento: string;
}

export interface Comprobante {
  /** El servicio, como se imprime: «Cambio de moneda», «Cobro de remesa»… */
  titulo: string;
  /** Operación, fecha, caja y trabajador. */
  datos: Linea[];
  /** Solo en Envío de giro: el que el remitente tiene que darle al beneficiario. */
  codigoDelGiro?: string;
  /** Los códigos del servicio: el de la remesa y el de la agencia, o el del giro. */
  referencias: Linea[];
  personas: Persona[];
  /** Lo que lleva al total: lo que entrega y la tasa, o lo que se envía y la tarifa. */
  cuenta: Linea[];
  /** Lo que el cliente se lleva o paga. Dos valores si parte se dio en CUP. */
  total: { etiqueta: string; valores: string[] };
  /** Vuelto, pago en CUP y redondeo, si los hubo. */
  liquidacion: Linea[];
}

/** Solo una operación completada tiene comprobante (FR-PRINT-1). */
export function tieneComprobante(op: OperationRecord): boolean {
  return op.estado === "Completada";
}

export function comprobanteDeOperacion(op: OperationRecord): Comprobante {
  const { amount, remittance: r, transfer: t } = op;
  const cliente = (titulo: Persona["titulo"]): Persona => ({
    titulo,
    nombre: op.cliente.nombre,
    documento: `${documentTypeShortLabel(op.cliente.documentType)} ${op.cliente.documentNumber}`,
  });
  const comun = {
    datos: [
      { etiqueta: "Operación", valor: op.codigo },
      { etiqueta: "Fecha", valor: formatDateTime(new Date(op.fechaHora)).replace(" · ", " ") },
      { etiqueta: "Caja", valor: op.caja },
      { etiqueta: "Trabajador", valor: op.worker },
    ],
    referencias: [],
    /* Las mismas líneas que en pantalla; el vuelto, con la etiqueta corta del ticket. */
    liquidacion: liquidacionComoLineas(op.liquidacion).map((l) =>
      l.etiqueta === "Vuelto al cliente" ? { ...l, etiqueta: "Vuelto" } : l,
    ),
  };

  if (amount.kind === "exchange") {
    return {
      ...comun,
      titulo: "Cambio de moneda",
      personas: [cliente("Cliente")],
      cuenta: [
        { etiqueta: "Entrega", valor: formatMoney(amount.source) },
        {
          etiqueta: "Tasa",
          valor: formatAppliedRateLine(amount.source.currency, amount.destination.currency, amount.appliedRate),
        },
      ],
      total: { etiqueta: "Recibe", valores: importes(entregadoAlCliente(amount.destination, op.liquidacion)) },
    };
  }

  if (r) {
    const debido = { amount: r.payoutAmount, currency: r.payoutCurrency };
    return {
      ...comun,
      titulo: "Cobro de remesa",
      referencias: [
        { etiqueta: "Remesa", valor: r.code },
        ...(r.reference ? [{ etiqueta: "Ref. Agencia", valor: r.reference }] : []),
      ],
      /* En los cobros el documento del beneficiario es siempre su carné. */
      personas: [{ titulo: "Beneficiario", nombre: r.beneficiaryName, documento: `CI ${r.beneficiaryIdentification}` }],
      cuenta: difiereDeLoDebido(debido, op.liquidacion) ? [{ etiqueta: "Importe", valor: formatMoney(debido) }] : [],
      total: { etiqueta: "Entregado", valores: importes(entregadoAlCliente(debido, op.liquidacion)) },
    };
  }

  if (t) {
    const beneficiario: Persona = {
      titulo: "Beneficiario",
      nombre: t.receiverName,
      documento: `CI ${t.receiverIdentification}`,
    };
    const referencia = t.reference ? [{ etiqueta: "Referencia", valor: t.reference }] : [];

    if (t.transferAction === "send") {
      const { currency } = amount.money;
      return {
        ...comun,
        titulo: "Envío de giro",
        codigoDelGiro: t.code,
        referencias: referencia,
        personas: [cliente("Remitente"), beneficiario],
        cuenta: t.tarifa
          ? [
              { etiqueta: "Recibe", valor: formatMoney({ amount: t.deliveryAmount, currency }) },
              { etiqueta: "Tarifa", valor: formatMoney({ amount: t.tarifa.cobrada, currency }) },
            ]
          : [],
        total: { etiqueta: "Total", valores: importes([amount.money]) },
      };
    }

    const debido = { amount: t.deliveryAmount, currency: t.senderCurrency };
    return {
      ...comun,
      titulo: "Cobro de giro",
      referencias: [{ etiqueta: "Giro", valor: t.code }, ...referencia],
      personas: [beneficiario],
      cuenta: difiereDeLoDebido(debido, op.liquidacion) ? [{ etiqueta: "Importe", valor: formatMoney(debido) }] : [],
      total: { etiqueta: "Entregado", valores: importes(entregadoAlCliente(debido, op.liquidacion)) },
    };
  }

  /* Cualquier otro servicio: el importe. */
  return {
    ...comun,
    titulo: op.servicio,
    personas: [cliente("Cliente")],
    cuenta: [],
    total: { etiqueta: "Total", valores: importes([amount.money]) },
  };
}

function importes(ms: readonly { amount: number; currency: string }[]): string[] {
  return ms.map((m) => formatMoney(m));
}

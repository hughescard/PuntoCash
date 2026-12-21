import { comprobarOperacionAction, registrarOperacionAction } from "../../../../_actions";
import type { EfectivoRegistrado } from "@/features/network/caja-operativa";
import { transferProvider, type CampoDelGiro, type TransferCreatePayload } from "@/features/transfers/transfer-provider";
import { senderFullName, type GiroDraft } from "./giro-types";
import { municipalityLabel, provinceLabel } from "./giro-validation";
import type { GiroCompleted } from "./giro-result";

export type ConfirmGiroOutcome =
  | { ok: true; completed: GiroCompleted }
  | {
      ok: false;
      message: string;
      /** Salen billetes (el vuelto) que los libros no tienen: hay que contar esta moneda antes de seguir. */
      recuento?: string;
      /** Los billetes ya no valen: hay que volver a marcarlos. */
      revisarBilletes?: boolean;
      /** PuntoCash cambió la tarifa de giros: hay que volver a cotizar. */
      tarifaCambiada?: boolean;
    };

/** Por qué los billetes ya no valen, en palabras del trabajador. */
const MENSAJE_DE_BILLETES: Readonly<Record<string, string>> = {
  "sin-vuelto": "La caja no tiene billetes para darle el vuelto, ni completándolo en CUP. No se registró nada: pídele al cliente que pague con otros billetes o con el importe justo.",
  "cierre-forzado": "El administrador cerró tu jornada. Esto no se registró.",
  "cobro-insuficiente": "El cliente da menos de lo que se le cobra. Revisa los billetes.",
  "importe-no-pagable": "El importe tiene fracciones menores que el billete más pequeño: no se puede cobrar en billetes. Cámbialo en el primer paso.",
  "propuesta-vencida": "Los billetes ya no cuadran con lo que toca, quizá porque cambió la caja. Revísalos.",
  "sin-esos-billetes": "Contada la caja, esos billetes no están. No se registró nada: vuelve a marcar el vuelto.",
};

/** Cómo se nombra cada campo que rechaza el proveedor (FR-GE-20). */
const NOMBRE_DEL_CAMPO: Readonly<Record<CampoDelGiro, string>> = {
  senderEmail: "correo del remitente",
  senderAddress: "dirección del remitente",
  senderCountry: "país del remitente",
  senderBirthCountry: "país de nacimiento del remitente",
  receiverName: "nombre del beneficiario",
  receiverIdentification: "carné del beneficiario",
  receiverPhone: "teléfono del beneficiario",
  receiverEmail: "correo del beneficiario",
  receiverAddress: "dirección del beneficiario",
  receiverProvince: "provincia de destino",
  receiverMunicipality: "municipio de destino",
};

/**
 * The only place `transferProvider.createTransfer` is ever called. Follows
 * the approved order of operations exactly (§41): validate everything local
 * first, call the external provider, and only on external success commit the
 * local operation + Caja movement + balance together. Caja is never mutated
 * before the external transfer succeeds, and no local operation is created
 * before that either.
 */
export async function confirmGiro(params: {
  draft: GiroDraft;
  worker: string;
  jornadaAbierta: boolean;
  monedasHabilitadas: readonly string[];
  /** Con qué billetes paga el cliente y el vuelto (bloque 4). */
  efectivo: EfectivoRegistrado;
}): Promise<ConfirmGiroOutcome> {
  const { draft } = params;

  if (!params.jornadaAbierta) {
    return { ok: false, message: "Debes tener una jornada abierta para registrar el giro." };
  }
  if (!params.monedasHabilitadas.includes(draft.senderCurrency)) {
    return { ok: false, message: `${draft.senderCurrency} ya no está habilitada en esta caja.` };
  }

  const payload: TransferCreatePayload = {
    receiverName: draft.beneficiary.receiverName.trim(),
    receiverEmail: draft.beneficiary.receiverEmail.trim() || undefined,
    receiverPhone: draft.beneficiary.receiverPhone.trim(),
    receiverAddress: draft.beneficiary.receiverAddress.trim(),
    receiverProvince: draft.beneficiary.receiverProvince,
    receiverMunicipality: draft.beneficiary.receiverMunicipality,
    deliveryMethod: "pickup",
    senderCurrency: draft.senderCurrency.toUpperCase(),
    deliveryAmount: draft.deliveryAmount,
    receiverIdentification: draft.beneficiary.receiverIdentification.trim(),
  };

  const operacion = {
    cliente: {
      nombre: senderFullName(draft.sender),
      documentType: draft.sender.documentType,
      documentNumber: draft.sender.documentNumber,
      telefono: draft.sender.phone,
      nacionalidad: draft.sender.nationality,
    },
    /* Entra el giro más su tarifa, en un solo movimiento (19/11/2026). */
    tramo: { currency: payload.senderCurrency, delta: draft.tarifa.total, concepto: "Envío de giro" },
    servicio: "Giros" as const,
    efectivo: params.efectivo,
    /* Con lo que el servidor comprueba la tarifa antes de crear el giro fuera. */
    transfer: {
      transferAction: "send" as const,
      code: "",
      receiverName: payload.receiverName,
      receiverIdentification: payload.receiverIdentification,
      deliveryMethod: payload.deliveryMethod,
      senderCurrency: payload.senderCurrency,
      deliveryAmount: draft.deliveryAmount,
      tarifa: draft.tarifa,
    },
  };
  /* Antes de crear el giro fuera, el servidor comprueba —sin escribir nada—
     que el cobro con ese vuelto se podría registrar. */
  const previa = await comprobarOperacionAction(operacion);
  if (!previa.ok) {
    if (previa.reason === "recuento-necesario" && previa.currency) {
      return { ok: false, message: "Hay que contar la moneda antes de dar el vuelto.", recuento: previa.currency };
    }
    if (previa.reason === "tarifa-cambiada" || previa.reason === "sin-tarifa-de-giro") {
      return {
        ok: false,
        tarifaCambiada: true,
        message:
          previa.reason === "sin-tarifa-de-giro"
            ? `PuntoCash retiró la tarifa de giros en ${draft.senderCurrency}: en esa moneda ya no se envían giros. No se registró nada.`
            : "PuntoCash cambió la tarifa mientras registrabas el giro. No se registró nada: revisa el importe y la tarifa nueva con el cliente.",
      };
    }
    return {
      ok: false,
      message: MENSAJE_DE_BILLETES[previa.reason] ?? "No se pudo comprobar el cobro. Vuelve a los billetes y revísalos.",
      revisarBilletes: previa.reason !== "cierre-forzado",
    };
  }

  const external = await transferProvider.createTransfer(payload);
  if (!external.ok && external.reason === "datos-rechazados") {
    const campos = external.campos.map((c) => NOMBRE_DEL_CAMPO[c]).join(", ");
    return {
      ok: false,
      message: `El proveedor rechazó datos del giro: ${campos}. Corrige el dato o pide asistencia a tu administrador.`,
    };
  }
  if (!external.ok) {
    return {
      ok: false,
      message: "No se pudo registrar el giro. Intenta nuevamente o solicita asistencia.",
    };
  }

  const registrada = await registrarOperacionAction({
    ...operacion,
    transfer: {
      transferAction: "send",
      externalId: external.transfer.id,
      code: external.transfer.code,
      reference: external.transfer.reference,
      sender: { ...draft.sender },
      receiverName: payload.receiverName,
      receiverEmail: payload.receiverEmail,
      receiverPhone: payload.receiverPhone,
      receiverAddress: payload.receiverAddress,
      receiverProvinceCode: payload.receiverProvince,
      receiverProvinceLabel: provinceLabel(payload.receiverProvince),
      receiverMunicipalityCode: payload.receiverMunicipality,
      receiverMunicipalityLabel: municipalityLabel(payload.receiverProvince, payload.receiverMunicipality),
      receiverIdentification: payload.receiverIdentification,
      deliveryMethod: payload.deliveryMethod,
      senderCurrency: payload.senderCurrency,
      deliveryAmount: draft.deliveryAmount,
      externalStatus: external.transfer.status,
      tarifa: draft.tarifa,
    },
  });
  if (!registrada.ok) {
    return { ok: false, message: "No se pudo registrar el movimiento en caja. Solicita asistencia: el giro ya existe en el servicio externo." };
  }
  const operationCode = registrada.value.codigo;
  const now = new Date(registrada.value.fechaHora);

  const completed: GiroCompleted = {
    operationCode,
    giroCode: external.transfer.code,
    giroReference: external.transfer.reference,
    sender: draft.sender,
    beneficiary: draft.beneficiary,
    senderCurrency: payload.senderCurrency,
    deliveryAmount: draft.deliveryAmount,
    tarifa: draft.tarifa,
    completedAt: now.toISOString(),
    ...(registrada.value.liquidacion ? { liquidacion: registrada.value.liquidacion } : {}),
  };

  return { ok: true, completed };
}

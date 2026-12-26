"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  canjearAccesoPendiente,
  descartarAccesoPendiente,
  registrarAccesoPendiente,
} from "@/features/admin/pending-access";
import { BLOQUEO_COOKIE, type Desbloqueo } from "@/features/auth/bloqueo";
import { DEMO_CODE } from "@/features/auth/two-factor";
import {
  abrirJornadaDeclarada,
  alcanzaParaEntregar,
  cerrarConArqueo,
  comprobarOperacionSimple,
  contextoDe,
  explicarCierre,
  darPorVistoElCierreForzado,
  declararConteoDeApertura,
  estadoDeCaja,
  habilitarMoneda,
  explicarRecuento,
  proponerCambio,
  opcionesParaRecibir,
  proponerCambioDeBilletes,
  proponerCobro,
  proponerPago,
  recontar,
  registrarCambio,
  registrarCambioDeBilletes,
  registrarFondos,
  registrarOperacionSimple,
  type AperturaDeclarada,
  type CambioDeBilletesPorRegistrar,
  type EfectivoRegistrado,
  type FondosPorRegistrar,
  type PropuestaDeCambio,
  type OpcionesParaRecibir,
  type PropuestaDeCobro,
  type PropuestaDePago,
  type RecuentoRegistrado,
  type CajaDenial,
  type ConteoPorBilletes,
  type ContextoDeCaja,
  type OperacionPorRegistrar,
} from "@/features/network/caja-operativa";
import type { Cotizacion } from "@/features/exchange/cotizacion";
import type { MovimientoDeJornada } from "@/features/network/jornadas";
import { CODIGO_DE_VINCULACION, emitirReto, findTerminalById, idDeEquipo, resolverTerminal } from "@/features/network/devices";
import { jornadaAbiertaDeCaja, type Jornada } from "@/features/network/jornadas";
import type { OperationClienteSnapshot, OperationRecord } from "@/features/operations/operations-history";
import { registrarContrasenaDeTrabajador, verificarCredencialesTrabajador } from "@/features/worker/acceso";
import {
  nuevoCodigoDeEquipo,
  WORKER_COOKIE_PATH,
  WORKER_DEVICE_COOKIE,
  WORKER_DEVICE_MAX_AGE_SECONDS,
  WORKER_PENDING_COOKIE,
  WORKER_SESSION_COOKIE,
  WORKER_SESSION_MAX_AGE_SECONDS,
  serializeWorkerSession,
} from "@/features/worker/sesion";
import { getContextoDeTrabajo } from "@/features/worker/sesion-servidor";
import { registroDeWorker } from "@/features/worker/vista";
import { consumirCaptura, loQueRecibe, queFaltaEnLaCaptura, requiereFotoDelCarne, type FaltaEnLaEntrega } from "@/features/network/fotos-del-carne";
import {
  canjearSolicitudDeKiosco,
  consultarSolicitudDeKiosco,
  type ConsultaDeSolicitud,
  type MotivoDeSolicitudNoValida,
} from "@/features/network/solicitudes-de-kiosco";
import { findSedeById } from "@/features/network/sedes";
import type { KioskRequest } from "@/features/kiosk/self-service-request";


/**
 * Las escrituras de `/worker`, todas en el servidor: el equipo, el acceso y
 * lo que el trabajador hace con su caja. Mismo reparto que `/admin`: las
 * cookies las escribe el servidor y cada escritura vuelve a resolver quién
 * opera y dónde antes de tocar nada.
 */

/* =========================================================================
 * El equipo
 * ====================================================================== */

export type EstadoDeEquipo =
  | { vinculado: true }
  | { vinculado: false; codigo: string };

/**
 * Lo que pide la pantalla de vinculación: si este navegador todavía no es un
 * equipo, genera su código de vinculación —seis caracteres hexadecimales que
 * ya no cambian—; si no está vinculado, se anuncia con él, y ese código es lo
 * que teclea el administrador en `/admin/equipos/vincular`.
 */
export async function prepararEquipo(): Promise<EstadoDeEquipo> {
  const store = await cookies();
  let codigo = store.get(WORKER_DEVICE_COOKIE)?.value ?? null;
  /* Una cookie de antes de la decisión del 26/11 no es un código: se genera uno. */
  if (!codigo || !CODIGO_DE_VINCULACION.test(codigo)) {
    codigo = nuevoCodigoDeEquipo();
    store.set(WORKER_DEVICE_COOKIE, codigo, {
      path: WORKER_COOKIE_PATH,
      httpOnly: true,
      sameSite: "lax",
      maxAge: WORKER_DEVICE_MAX_AGE_SECONDS,
    });
  }
  const reto = emitirReto("caja", codigo);
  if (!reto) return { vinculado: true };
  return { vinculado: false, codigo: reto.code };
}

/** Pregunta, sin escribir nada, si el administrador ya vinculó este equipo. */
export async function consultarEquipo(): Promise<boolean> {
  const store = await cookies();
  return resolverTerminal("caja", store.get(WORKER_DEVICE_COOKIE)?.value)?.status === "vinculado";
}

/**
 * **Solo en la demostración.** Hace que este navegador sea uno de los equipos
 * de caja que la red ya tiene vinculados, para poder operar en las sedes de
 * la demostración sin pasar por `/admin`. En el producto un equipo es la
 * máquina física: no se elige.
 */
export async function usarEquipoDeDemostracion(terminalId: string): Promise<void> {
  const terminal = findTerminalById(terminalId);
  if (!terminal || terminal.kind !== "caja") return;
  const store = await cookies();
  store.set(WORKER_DEVICE_COOKIE, terminal.codigo, {
    path: WORKER_COOKIE_PATH,
    httpOnly: true,
    sameSite: "lax",
    maxAge: WORKER_DEVICE_MAX_AGE_SECONDS,
  });
  store.delete({ name: WORKER_SESSION_COOKIE, path: WORKER_COOKIE_PATH });
  revalidatePath("/worker", "layout");
  redirect("/worker/login");
}

/* =========================================================================
 * El acceso
 * ====================================================================== */

export type WorkerLoginResult =
  | { status: "challenge-required"; correoEnmascarado: string }
  | { status: "invalid-credentials" }
  | { status: "other-branch" }
  | { status: "account-blocked" }
  | { status: "sede-sin-operar" }
  | { status: "network-error" };

/** Paso 1 (**FR-AUTH-1** a **FR-AUTH-9**): credenciales, en el servidor. */
export async function iniciarAccesoTrabajador(credentials: {
  identifier: string;
  password: string;
}): Promise<WorkerLoginResult> {
  const store = await cookies();
  const check = await verificarCredencialesTrabajador(credentials, idDeEquipo("caja", store.get(WORKER_DEVICE_COOKIE)?.value));
  if (check.status !== "ok") return { status: check.status };

  const id = registrarAccesoPendiente(check.workerId, DEMO_CODE);
  store.set(WORKER_PENDING_COOKIE, id, { path: WORKER_COOKIE_PATH, httpOnly: true, sameSite: "lax", maxAge: 10 * 60 });
  return { status: "challenge-required", correoEnmascarado: check.correoEnmascarado };
}

/** Paso 2 **[R13]**: abre la sesión solo con el código del reto de esta cookie. */
export async function abrirSesionTrabajador(code: string): Promise<void> {
  const store = await cookies();
  const workerId = canjearAccesoPendiente(store.get(WORKER_PENDING_COOKIE)?.value, code);
  if (!workerId) return;
  store.delete({ name: WORKER_PENDING_COOKIE, path: WORKER_COOKIE_PATH });

  const terminalId = idDeEquipo("caja", store.get(WORKER_DEVICE_COOKIE)?.value);
  if (!terminalId || !contextoDe({ workerId, terminalId }).ok) return;

  store.delete({ name: BLOQUEO_COOKIE, path: WORKER_COOKIE_PATH });
  store.set(WORKER_SESSION_COOKIE, serializeWorkerSession({ workerId, terminalId }), {
    path: WORKER_COOKIE_PATH,
    httpOnly: true,
    sameSite: "lax",
    maxAge: WORKER_SESSION_MAX_AGE_SECONDS,
  });
  /* La jornada abierta de quien entra vuelve a tener a alguien delante. */
  const t = findTerminalById(terminalId);
  const j = t?.registerId ? jornadaAbiertaDeCaja(t.registerId) : null;
  if (j && j.workerId === workerId) j.sesionActiva = true;
}

export async function descartarAccesoTrabajador(): Promise<void> {
  const store = await cookies();
  descartarAccesoPendiente(store.get(WORKER_PENDING_COOKIE)?.value);
  store.delete({ name: WORKER_PENDING_COOKIE, path: WORKER_COOKIE_PATH });
}

export async function cerrarSesionTrabajador(): Promise<void> {
  const store = await cookies();
  const ctx = await getContextoDeTrabajo();
  if (ctx) {
    const j = jornadaAbiertaDeCaja(ctx.register.id);
    if (j && j.workerId === ctx.worker.id) j.sesionActiva = false;
  }
  store.delete({ name: WORKER_SESSION_COOKIE, path: WORKER_COOKIE_PATH });
  store.delete({ name: WORKER_PENDING_COOKIE, path: WORKER_COOKIE_PATH });
  store.delete({ name: BLOQUEO_COOKIE, path: WORKER_COOKIE_PATH });
  redirect("/worker/login");
}

/* =========================================================================
 * Bloqueo por inactividad (`features/auth/bloqueo.ts`)
 * ====================================================================== */

export async function bloquearSesionTrabajador(): Promise<void> {
  const store = await cookies();
  store.set(BLOQUEO_COOKIE, "1", { path: WORKER_COOKIE_PATH, httpOnly: true, sameSite: "lax", maxAge: WORKER_SESSION_MAX_AGE_SECONDS });
}

/** Solo la contraseña: la sesión ya pasó por el segundo factor. */
export async function desbloquearSesionTrabajador(contrasena: string): Promise<Desbloqueo> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return "sin-acceso";
  const check = await verificarCredencialesTrabajador({ identifier: ctx.worker.identifier, password: contrasena }, ctx.terminal.id);
  if (check.status === "network-error") return "sin-conexion";
  if (check.status === "invalid-credentials") return "incorrecta";
  if (check.status !== "ok") return "sin-acceso";
  const store = await cookies();
  store.delete({ name: BLOQUEO_COOKIE, path: WORKER_COOKIE_PATH });
  return "ok";
}

/** **Solo en la demostración**: lo fijado al recuperar la contraseña, al servidor. */
export async function guardarContrasenaTrabajadorAction(cuenta: string, contrasena: string): Promise<void> {
  registrarContrasenaDeTrabajador(cuenta, contrasena);
}

/* =========================================================================
 * La caja
 * ====================================================================== */

export type AccionDeCaja<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      /**
       * `falta-foto-del-carne`: una remesa o un giro cobrado sin las dos fotos del carné del beneficiario.
       * `falta-firma`: con las fotos, pero sin la firma del beneficiario de lo que se le entrega.
       */
      reason: CajaDenial | "sin-sesion" | FaltaEnLaEntrega;
      currency?: string;
      cotizacion?: Cotizacion;
    };

async function conCaja<T>(fn: (ctx: ContextoDeCaja) => AccionDeCaja<T>): Promise<AccionDeCaja<T>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  const r = fn(ctx);
  /* Tras un cierre forzado, la pantalla vuelve a pedir la foto para que el aviso salga al momento. */
  if (r.ok || r.reason === "cierre-forzado") revalidatePath("/worker", "layout");
  return r;
}

/** Un conteo por billete, como llega de la pantalla: por moneda, cuántos de cada denominación. */
type Conteo = readonly ConteoPorBilletes[];

/** La explicación de una diferencia: el supervisor viaja por su identificador de la lista. */
type Explicaciones = readonly { currency: string; motivo?: string; observaciones?: string; supervisorId?: string }[];

/** El trabajador da por leído el aviso de que la administración cerró su jornada. */
export async function verCierreForzadoAction(): Promise<AccionDeCaja<null>> {
  return conCaja((ctx) => darPorVistoElCierreForzado(ctx));
}

/**
 * Pregunta, sin escribir nada, si la administración cerró por la fuerza la
 * jornada de quien opera. Lo consulta la pantalla cada pocos segundos mientras
 * tiene la jornada abierta, para avisarle al momento aunque esté operando.
 */
export async function hayCierreForzadoAction(): Promise<boolean> {
  const ctx = await getContextoDeTrabajo();
  return ctx ? estadoDeCaja(ctx).cierreForzadoPropio !== null : false;
}

/** Declara el conteo de apertura: desde aquí ya no se cambia. */
export async function declararAperturaAction(conteos: Conteo): Promise<AccionDeCaja<AperturaDeclarada>> {
  return conCaja((ctx) => declararConteoDeApertura(ctx, conteos));
}

/** Abre con lo declarado; solo viajan los motivos de las diferencias. */
export async function abrirJornadaAction(explicaciones: Explicaciones): Promise<AccionDeCaja<{ openedAt: string }>> {
  return conCaja((ctx) => {
    const r = abrirJornadaDeclarada(ctx, explicaciones);
    return r.ok ? { ok: true, value: { openedAt: r.value.openedAt } } : r;
  });
}

export interface CierreRegistrado {
  jornadaId: string;
  openedAt: string;
  closedAt: string;
  /**
   * Lo contado y la diferencia; **sin el esperado**: Worker no ve el saldo en
   * libros. Si el total cuadró pero los billetes no, `composicion` dice qué
   * cambió por denominación.
   */
  monedas: readonly {
    currency: string;
    contado: number;
    diferencia: number;
    composicion?: Readonly<Record<string, number>>;
    motivo?: string;
    observaciones?: string;
    supervisor?: string;
  }[];
}

function aCierreRegistrado(j: Jornada): CierreRegistrado {
  return {
    jornadaId: j.id,
    openedAt: j.openedAt,
    closedAt: j.closedAt!,
    monedas: (j.arqueo?.monedas ?? []).map((a) => ({
      currency: a.currency,
      contado: a.contado,
      diferencia: a.diferencia,
      ...(a.composicion ? { composicion: a.composicion } : {}),
      ...(a.motivo ? { motivo: a.motivo } : {}),
      ...(a.observaciones ? { observaciones: a.observaciones } : {}),
      ...(a.supervisor ? { supervisor: a.supervisor } : {}),
    })),
  };
}

/**
 * Arqueo y cierre en un solo acto: el conteo, hecho a ciegas y billete a
 * billete, cierra la jornada en el momento de confirmarlo. Los motivos van
 * después.
 */
export async function cerrarConArqueoAction(conteos: Conteo): Promise<AccionDeCaja<CierreRegistrado>> {
  return conCaja((ctx) => {
    const r = cerrarConArqueo(ctx, conteos);
    return r.ok ? { ok: true, value: aCierreRegistrado(r.value) } : r;
  });
}

/** Los motivos de las diferencias del cierre que se acaba de hacer. */
export async function explicarCierreAction(jornadaId: string, explicaciones: Explicaciones): Promise<AccionDeCaja<CierreRegistrado>> {
  return conCaja((ctx) => {
    const r = explicarCierre(ctx, jornadaId, explicaciones);
    return r.ok ? { ok: true, value: aCierreRegistrado(r.value) } : r;
  });
}

/**
 * Sí o no: ¿puede la caja entregar este importe? Se pregunta solo en la
 * confirmación de una entrega a un proveedor externo (Remesas, Cobrar giro).
 *
 * **Para producción:** la llamada al proveedor debe hacerse dentro de la
 * misma acción de servidor que registra la operación, y esta pregunta
 * desaparecer: una acción que responde sí o no a cualquier importe permite,
 * con paciencia, acotar el saldo desde las herramientas del navegador.
 */
export async function alcanzaParaEntregarAction(currency: string, importe: number): Promise<boolean> {
  const ctx = await getContextoDeTrabajo();
  return ctx ? alcanzaParaEntregar(ctx, currency, importe) : false;
}

export async function habilitarMonedaAction(currency: string): Promise<AccionDeCaja<string>> {
  return conCaja((ctx) => habilitarMoneda(ctx, currency));
}

export async function registrarCambioAction(input: {
  cliente: OperationClienteSnapshot;
  sourceCurrency: string;
  destinationCurrency: string;
  sourceAmount: number;
  destinationAmountVisto: number;
  efectivo?: EfectivoRegistrado;
}): Promise<AccionDeCaja<OperationRecord>> {
  return conCaja((ctx) => {
    const r = registrarCambio(ctx, input);
    return r.ok ? { ok: true, value: sinRed(r.value) } : r;
  });
}

/**
 * `fotoDelCarne` es la captura abierta en la confirmación: una remesa o un
 * giro cobrado no se registran sin las dos fotos del carné de quien cobra ni
 * sin su firma de lo que recibe. Al registrar, las fotos y la firma pasan a la
 * operación y la captura queda usada.
 */
export async function registrarOperacionAction(
  op: OperacionPorRegistrar,
  fotoDelCarne?: string,
): Promise<AccionDeCaja<OperationRecord>> {
  return conCaja((ctx) => {
    const falta = queFaltaEnLaEntrega(ctx, op, fotoDelCarne);
    if (falta) return { ok: false, reason: falta };
    const r = registrarOperacionSimple(ctx, op);
    if (!r.ok) return r;
    if (fotoDelCarne && requiereFotoDelCarne(op)) consumirCaptura(fotoDelCarne, ctx.worker.id, r.value.codigo);
    return { ok: true, value: sinRed(r.value) };
  });
}

/** La frase de la firma la calcula el servidor con lo que se va a registrar, no la toma de la pantalla. */
function queFaltaEnLaEntrega(ctx: ContextoDeCaja, op: OperacionPorRegistrar, fotoDelCarne: string | undefined): FaltaEnLaEntrega | null {
  if (!requiereFotoDelCarne(op)) return null;
  return queFaltaEnLaCaptura(fotoDelCarne, ctx.worker.id, {
    documento: op.cliente.documentNumber,
    recibe: loQueRecibe(op.tramo.currency, Math.abs(op.tramo.delta), op.efectivo),
  });
}

/* -- Propuestas de billetes (bloque 4): no registran nada ------------------ */

/** Qué billetes dar de vuelto y entregar en un cambio de moneda; si no se paga entero, el importe más cercano que sí. */
export async function proponerCambioAction(input: {
  sourceCurrency: string;
  destinationCurrency: string;
  sourceAmount: number;
  paga: Readonly<Record<string, number>>;
}): Promise<AccionDeCaja<PropuestaDeCambio> & { cotizacion?: Cotizacion }> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  return proponerCambio(ctx, input);
}

/** «Recibir un importe» que no se cobra exacto: las cifras cercanas y si la caja puede servirlas. */
export async function opcionesParaRecibirAction(input: {
  sourceCurrency: string;
  destinationCurrency: string;
  recibir: number;
}): Promise<AccionDeCaja<OpcionesParaRecibir>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  return opcionesParaRecibir(ctx, input);
}

/** Qué billetes dar de vuelto a un cliente que paga de más. */
export async function proponerCobroAction(input: {
  currency: string;
  importe: number;
  paga: Readonly<Record<string, number>>;
}): Promise<AccionDeCaja<PropuestaDeCobro>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  return proponerCobro(ctx, input);
}

/** Con qué billetes pagar un importe a un cliente. */
export async function proponerPagoAction(input: { currency: string; importe: number }): Promise<AccionDeCaja<PropuestaDePago>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  return proponerPago(ctx, input);
}

/** Comprueba, sin registrar nada, que la operación se podría registrar ahora: antes de dar nada por hecho en un proveedor externo. */
export async function comprobarOperacionAction(op: OperacionPorRegistrar, fotoDelCarne?: string): Promise<AccionDeCaja<null>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  /* Antes de dar nada por hecho en el proveedor: sin las fotos y la firma, la entrega no sigue. */
  const falta = queFaltaEnLaEntrega(ctx, op, fotoDelCarne);
  if (falta) return { ok: false, reason: falta };
  return comprobarOperacionSimple(ctx, op);
}

function sinRed(o: OperationRecord): OperationRecord {
  return registroDeWorker(o);
}

/* ==========================================================================
 * Fondos, cambio de billetes y recuento (bloque 3)
 * ====================================================================== */

/** Lo que vuelve a la pantalla tras registrar: **sin saldos** (Worker opera a ciegas). */
export interface MovimientoRegistrado {
  id: string;
  fechaHora: string;
  concepto: string;
  currency: string;
  amount: number;
  billetes: Readonly<Record<string, number>>;
  supervisor?: string;
  observaciones?: string;
}

function aRegistrado(m: MovimientoDeJornada): MovimientoRegistrado {
  return {
    id: m.id,
    fechaHora: m.fechaHora,
    concepto: m.concepto,
    currency: m.currency,
    amount: m.amount,
    billetes: m.billetes ?? {},
    ...(m.supervisor ? { supervisor: m.supervisor } : {}),
    ...(m.observaciones ? { observaciones: m.observaciones } : {}),
  };
}

/** Reposición o retiro. Si saldrían billetes que los libros no tienen, responde `recuento-necesario`. */
export async function registrarFondosAction(f: FondosPorRegistrar): Promise<AccionDeCaja<MovimientoRegistrado>> {
  return conCaja((ctx) => {
    const r = registrarFondos(ctx, f);
    return r.ok ? { ok: true, value: aRegistrado(r.value) } : r;
  });
}

/** Qué billetes darle a un cliente por los suyos. No registra nada. */
export async function proponerCambioDeBilletesAction(
  currency: string,
  entran: Readonly<Record<string, number>>,
): Promise<AccionDeCaja<Readonly<Record<string, number>>>> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, reason: "sin-sesion" };
  return proponerCambioDeBilletes(ctx, currency, entran);
}

export async function registrarCambioDeBilletesAction(c: CambioDeBilletesPorRegistrar): Promise<AccionDeCaja<MovimientoRegistrado>> {
  return conCaja((ctx) => {
    const r = registrarCambioDeBilletes(ctx, c);
    return r.ok ? { ok: true, value: aRegistrado(r.value) } : r;
  });
}

/** El recuento de una moneda que pidió el sistema. Devuelve la diferencia, nunca lo que decían los libros. */
export async function recontarAction(conteo: ConteoPorBilletes): Promise<AccionDeCaja<RecuentoRegistrado>> {
  return conCaja((ctx) => recontar(ctx, conteo));
}

export async function explicarRecuentoAction(
  movimientoId: string,
  e: { motivo?: string; observaciones?: string },
): Promise<AccionDeCaja<{ motivo: string }>> {
  return conCaja((ctx) => {
    const r = explicarRecuento(ctx, movimientoId, e);
    return r.ok ? { ok: true, value: { motivo: r.value.motivo! } } : r;
  });
}

/* =========================================================================
 * Solicitudes del kiosco de autoservicio
 * ====================================================================== */

export type SolicitudDeKioscoLeida =
  | { ok: true; solicitud: KioskRequest }
  | { ok: false; motivo: MotivoDeSolicitudNoValida; sede?: string };

function conNombreDeSede(consulta: ConsultaDeSolicitud): SolicitudDeKioscoLeida {
  if (consulta.ok) return consulta;
  return consulta.sede ? { ...consulta, sede: findSedeById(consulta.sede)?.name ?? consulta.sede } : consulta;
}

/** Lo que el cliente preparó en un kiosco, si es de la sede de esta caja. No la gasta. */
export async function consultarSolicitudDeKioscoAction(code: string): Promise<SolicitudDeKioscoLeida> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, motivo: "no-encontrada" };
  return conNombreDeSede(consultarSolicitudDeKiosco(ctx.sede.id, code));
}

/**
 * Gasta la solicitud al continuar con ella: un código, una visita a caja. Se
 * vuelve a comprobar en el mismo acto, porque pudo vencer o canjearla otra
 * caja mientras el trabajador la leía.
 */
export async function canjearSolicitudDeKioscoAction(code: string): Promise<SolicitudDeKioscoLeida> {
  const ctx = await getContextoDeTrabajo();
  if (!ctx) return { ok: false, motivo: "no-encontrada" };
  return conNombreDeSede(canjearSolicitudDeKiosco(ctx.sede.id, code));
}

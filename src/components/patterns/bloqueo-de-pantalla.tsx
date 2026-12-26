"use client";

import * as React from "react";
import { LockKeyhole } from "lucide-react";

import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  Field,
  PasswordInput,
  fieldAria,
} from "@/components/ui";
import { Logo } from "@/components/brand/logo";
import { INTENTOS_DE_DESBLOQUEO, MINUTOS_DE_INACTIVIDAD, type Desbloqueo } from "@/features/auth/bloqueo";

const LIMITE_MS = MINUTOS_DE_INACTIVIDAD * 60_000;
const GESTOS = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"] as const;

const CONTRASENA = { id: "bloqueo-contrasena", label: "Contraseña" } as const;

const Bloqueada = React.createContext(false);
/** Para lo que abre ventanas por su cuenta: con la pantalla bloqueada, espera. */
export const usePantallaBloqueada = (): boolean => React.useContext(Bloqueada);

/* La actividad se comparte entre pestañas; sin almacenamiento, vale la de esta. */
const clave = (app: string) => `pc-actividad:${app}`;
const claveBloqueo = (app: string) => `pc-bloqueo:${app}`;
function leer(k: string): string | null {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
}
function escribir(k: string, v: string): void {
  try {
    window.localStorage.setItem(k, v);
  } catch {
    /* Navegador sin almacenamiento: el bloqueo sigue funcionando en esta pestaña. */
  }
}

/** En la pantalla de acceso: una sesión nueva no hereda la inactividad de la anterior. */
export function OlvidarActividad({ app }: { app: BloqueoDePantallaProps["app"] }): null {
  React.useEffect(() => {
    try {
      window.localStorage.removeItem(clave(app));
      window.localStorage.removeItem(claveBloqueo(app));
    } catch {
      /* Sin almacenamiento no hay nada que olvidar. */
    }
  }, [app]);
  return null;
}

export interface BloqueoDePantallaProps {
  /** Qué aplicación: cada una se bloquea por su lado. */
  app: "worker" | "admin" | "super-admin";
  nombre: string;
  /** Lo que recuerda el servidor: una recarga no desbloquea. */
  bloqueadaAlCargar: boolean;
  bloquear: () => Promise<void>;
  desbloquear: (contrasena: string) => Promise<Desbloqueo>;
  cerrarSesion: () => Promise<void>;
  children: React.ReactNode;
}

/**
 * Tapa la pantalla tras 10 minutos sin uso y pide la contraseña. Lo de debajo
 * sigue montado: al volver, la operación está como se dejó.
 */
export function BloqueoDePantalla({
  app,
  nombre,
  bloqueadaAlCargar,
  bloquear,
  desbloquear,
  cerrarSesion,
  children,
}: BloqueoDePantallaProps): React.JSX.Element {
  const [bloqueada, setBloqueada] = React.useState(bloqueadaAlCargar);
  /* La acción llega con otra identidad cada vez que el servidor vuelve a pintar;
     si el efecto dependiera de ella, cada refresco contaría como actividad. */
  const alBloquear = React.useRef(bloquear);
  React.useEffect(() => {
    alBloquear.current = bloquear;
  });

  React.useEffect(() => {
    if (bloqueada) return;
    let ultimo = Date.now();
    let anotado = ultimo;

    const vencida = () => Date.now() - Math.max(ultimo, Number(leer(clave(app)) ?? 0)) >= LIMITE_MS;
    const cerrar = () => {
      setBloqueada(true);
      escribir(claveBloqueo(app), "1");
      void alBloquear.current().catch(() => undefined);
    };
    /* Primero se mira si ya venció: el gesto que despierta un equipo dormido no cuenta como uso. */
    const gesto = () => {
      if (vencida()) return cerrar();
      ultimo = Date.now();
      if (ultimo - anotado > 5_000) {
        anotado = ultimo;
        escribir(clave(app), String(ultimo));
      }
    };
    const mirar = () => {
      if (vencida()) cerrar();
    };
    const otraPestana = (e: StorageEvent) => {
      if (e.key === claveBloqueo(app) && e.newValue === "1") setBloqueada(true);
    };

    /* Al montar: si el navegador se cerró con la sesión abierta y ya pasó el tiempo, se bloquea. */
    const alMontar = setTimeout(() => {
      const previa = Number(leer(clave(app)) ?? 0);
      if (previa > 0 && Date.now() - previa >= LIMITE_MS) cerrar();
      else escribir(clave(app), String(Date.now()));
    }, 0);
    const id = setInterval(mirar, 5_000);
    for (const g of GESTOS) window.addEventListener(g, gesto, { capture: true, passive: true });
    document.addEventListener("visibilitychange", mirar);
    window.addEventListener("storage", otraPestana);
    return () => {
      clearTimeout(alMontar);
      clearInterval(id);
      for (const g of GESTOS) window.removeEventListener(g, gesto, { capture: true });
      document.removeEventListener("visibilitychange", mirar);
      window.removeEventListener("storage", otraPestana);
    };
  }, [app, bloqueada]);

  /* Al desbloquear en una pestaña se abren las demás. */
  React.useEffect(() => {
    if (!bloqueada) return;
    const abierta = (e: StorageEvent) => {
      if (e.key === claveBloqueo(app) && e.newValue === "0") setBloqueada(false);
    };
    window.addEventListener("storage", abierta);
    return () => window.removeEventListener("storage", abierta);
  }, [app, bloqueada]);

  function abrir() {
    escribir(clave(app), String(Date.now()));
    escribir(claveBloqueo(app), "0");
    setBloqueada(false);
  }

  return (
    <Bloqueada.Provider value={bloqueada}>
      {children}
      {bloqueada ? (
        <Candado nombre={nombre} desbloquear={desbloquear} cerrarSesion={cerrarSesion} alAbrir={abrir} />
      ) : null}
    </Bloqueada.Provider>
  );
}

function Candado({
  nombre,
  desbloquear,
  cerrarSesion,
  alAbrir,
}: Pick<BloqueoDePantallaProps, "nombre" | "desbloquear" | "cerrarSesion"> & { alAbrir: () => void }): React.JSX.Element {
  const [contrasena, setContrasena] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [sinConexion, setSinConexion] = React.useState(false);
  const [enviando, setEnviando] = React.useState(false);
  const [fallos, setFallos] = React.useState(0);
  const campo = React.useRef<HTMLInputElement>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (!contrasena) {
      setError("Escribe tu contraseña.");
      campo.current?.focus();
      return;
    }
    setEnviando(true);
    setError(undefined);
    setSinConexion(false);
    const r = await desbloquear(contrasena).catch((): Desbloqueo => "sin-conexion");
    if (r === "ok") return alAbrir();
    if (r === "sin-acceso" || (r === "incorrecta" && fallos + 1 >= INTENTOS_DE_DESBLOQUEO)) {
      await cerrarSesion();
      return;
    }
    setEnviando(false);
    if (r === "sin-conexion") return setSinConexion(true);
    const quedan = INTENTOS_DE_DESBLOQUEO - fallos - 1;
    setFallos(fallos + 1);
    setContrasena("");
    setError(`La contraseña no es correcta. ${quedan === 1 ? "Queda 1 intento" : `Quedan ${quedan} intentos`}.`);
    requestAnimationFrame(() => campo.current?.focus());
  }

  const noSeCierra = (e: Event) => e.preventDefault();

  return (
    <Dialog open>
      {/* Opaca: debajo hay importes y datos de clientes. */}
      <DialogPortal>
        <DialogOverlay className="z-[60] bg-navy" />
      </DialogPortal>
      <DialogContent
        hideClose
        size="sm"
        className="z-[70]"
        onEscapeKeyDown={noSeCierra}
        onPointerDownOutside={noSeCierra}
        onInteractOutside={noSeCierra}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          campo.current?.focus();
        }}
      >
        <form noValidate onSubmit={(e) => void enviar(e)} className="flex flex-col gap-6 p-6">
          <Logo size="sm" />
          <div className="flex flex-col gap-1.5">
            <DialogTitle className="flex items-center gap-2">
              <LockKeyhole className="size-5 shrink-0" aria-hidden="true" />
              Pantalla bloqueada
            </DialogTitle>
            <DialogDescription>
              {nombre}, pasaron {MINUTOS_DE_INACTIVIDAD} minutos sin actividad. Escribe tu contraseña y sigue donde lo dejaste.
            </DialogDescription>
          </div>
          {sinConexion ? (
            <Alert variant="error" title="No se pudo comprobar la contraseña">
              Revisa la conexión y vuelve a intentarlo.
            </Alert>
          ) : null}
          <Field {...CONTRASENA} error={error}>
            <PasswordInput
              ref={campo}
              {...fieldAria({ ...CONTRASENA, error })}
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              invalid={Boolean(error)}
              disabled={enviando}
            />
          </Field>
          <div className="flex flex-col gap-2">
            <Button type="submit" block loading={enviando}>
              Desbloquear
            </Button>
            <Button type="button" variant="tertiary" block disabled={enviando} onClick={() => void cerrarSesion()}>
              Cerrar sesión
            </Button>
            <p className="text-center text-caption text-text-secondary">Al cerrar sesión se pierde lo que tengas a medias.</p>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

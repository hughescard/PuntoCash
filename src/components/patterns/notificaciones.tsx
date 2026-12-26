"use client";

import * as React from "react";
import { CheckCircle2, X } from "lucide-react";

export interface Notificacion {
  titulo: string;
  texto?: string;
}

const Contexto = React.createContext<(n: Notificacion) => void>(() => undefined);
/** Confirma algo que ya se ve hecho en la pantalla y no pide nada más. */
export const useNotificar = (): ((n: Notificacion) => void) => React.useContext(Contexto);

/**
 * Confirmaciones arriba a la derecha (§22). **No se van solas**: las cierra
 * quien las lee, con la ✕. Siguen ahí al cambiar de pantalla; la más reciente,
 * arriba. Solo para lo que salió bien: un error se queda donde ocurrió.
 *
 * Como se quedan, no pueden tapar los botones de la cabecera de la página: su
 * alto se publica en `--pc-alto-notificaciones` y `AppMain` baja lo que ocupan.
 */
export function Notificaciones({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [lista, setLista] = React.useState<readonly (Notificacion & { id: number })[]>([]);
  const siguiente = React.useRef(0);
  const notificar = React.useCallback((n: Notificacion) => {
    siguiente.current += 1;
    const id = siguiente.current;
    setLista((l) => [{ ...n, id }, ...l]);
  }, []);

  const region = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const el = region.current;
    if (!el) return;
    const raiz = document.documentElement.style;
    const medir = new ResizeObserver(() => raiz.setProperty("--pc-alto-notificaciones", `${el.offsetHeight}px`));
    medir.observe(el);
    return () => {
      medir.disconnect();
      raiz.removeProperty("--pc-alto-notificaciones");
    };
  }, []);

  return (
    <Contexto.Provider value={notificar}>
      {children}
      {/* La región existe siempre: un lector de pantalla solo anuncia lo que
          entra en una región que ya estaba. */}
      <section
        ref={region}
        aria-label="Notificaciones"
        className="pointer-events-none fixed inset-x-4 top-36 z-[55] max-h-[60dvh] overflow-y-auto sm:left-auto sm:right-6 sm:top-[calc(var(--spacing-header)+1rem)] sm:w-[24rem] print:hidden"
      >
        <ul role="status" aria-live="polite" className="flex flex-col gap-3">
          {lista.map((n) => (
            <li
              key={n.id}
              className="pointer-events-auto flex items-start gap-3 rounded-control border border-l-4 border-border border-l-success bg-surface p-4 shadow-overlay"
            >
              <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-body-sm font-semibold text-text-primary">{n.titulo}</p>
                {n.texto ? <p className="mt-0.5 text-body-sm text-text-secondary">{n.texto}</p> : null}
              </div>
              <button
                type="button"
                aria-label={`Cerrar la notificación «${n.titulo}»`}
                onClick={() => setLista((l) => l.filter((x) => x.id !== n.id))}
                className="-m-3 grid size-11 shrink-0 place-items-center rounded-control text-text-secondary outline-none hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-solid focus-visible:outline-primary"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </Contexto.Provider>
  );
}

/** Para una ventana: cuando la acción sale bien, se cierra y lo confirma. */
export function useNotificarAlTerminar(
  estado: { ok: true; mensaje: string } | { ok: false } | { ok: boolean; mensaje?: string } | null,
  titulo: string,
  alTerminar?: () => void,
): void {
  const notificar = useNotificar();
  const avisado = React.useRef<unknown>(null);
  React.useEffect(() => {
    if (!estado?.ok || avisado.current === estado) return;
    avisado.current = estado;
    const texto = "mensaje" in estado ? estado.mensaje : undefined;
    notificar(texto ? { titulo, texto } : { titulo });
    alTerminar?.();
  });
}

const yaAvisadas = new Set<string>();

/**
 * Para una página a la que se llega tras guardar en otra (`?guardada=`). `vez`
 * la pone el servidor en cada visita: volver atrás o repintar no la repite. Los
 * parámetros se quitan de la dirección para que recargar tampoco.
 */
export function NotificarAlLlegar({
  vez,
  titulo,
  texto,
  parametros,
}: Notificacion & { vez: string; parametros: readonly string[] }): null {
  const notificar = useNotificar();
  React.useEffect(() => {
    if (yaAvisadas.has(vez)) return;
    yaAvisadas.add(vez);
    notificar(texto ? { titulo, texto } : { titulo });
    const url = new URL(window.location.href);
    for (const q of parametros) url.searchParams.delete(q);
    window.history.replaceState(null, "", url);
  }, [vez, titulo, texto, parametros, notificar]);
  return null;
}

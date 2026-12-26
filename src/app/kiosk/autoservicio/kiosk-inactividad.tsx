"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";

const INICIO = "/kiosk/autoservicio";
/** Sin tocar el kiosco: a los 45 s pregunta y a los 60 s vuelve al inicio. */
const AVISO_MS = 45_000;
const REINICIO_MS = 60_000;

const GESTOS = ["pointerdown", "keydown", "wheel", "touchmove"] as const;

/**
 * El kiosco se queda solo cuando el cliente se va, y lo que escribió —nombre,
 * documento, teléfono, el código de su solicitud— no puede quedarse en pantalla
 * para el siguiente. Fuera del inicio, tras 45 s sin que nadie lo toque
 * pregunta si sigue ahí; a los 60 s descarta lo escrito y vuelve al inicio.
 *
 * Cuenta contra el reloj, no contra el número de avisos del temporizador: si el
 * equipo se durmió, al despertar ya está en el inicio.
 */
export function KioskInactividad(): React.JSX.Element | null {
  const ruta = usePathname();
  const router = useRouter();
  const ultimo = React.useRef(0);
  const [quedan, setQuedan] = React.useState<number | null>(null);
  const activo = ruta !== INICIO;

  React.useEffect(() => {
    if (!activo) return;
    ultimo.current = Date.now();

    /* Con el aviso abierto manda `seguir`, al completarse el toque. Si el aviso
       se quitara al apoyar el dedo, el toque terminaría sobre lo que hay
       debajo y podría pulsar un botón que el cliente no veía. */
    const tocar = () => {
      if (Date.now() - ultimo.current < AVISO_MS) ultimo.current = Date.now();
    };
    const id = setInterval(() => {
      const quieto = Date.now() - ultimo.current;
      if (quieto >= REINICIO_MS) {
        clearInterval(id);
        router.replace(INICIO);
      } else if (quieto >= AVISO_MS) {
        setQuedan(Math.ceil((REINICIO_MS - quieto) / 1000));
      }
    }, 1_000);
    for (const g of GESTOS) window.addEventListener(g, tocar, { capture: true, passive: true });
    return () => {
      clearInterval(id);
      for (const g of GESTOS) window.removeEventListener(g, tocar, { capture: true });
      setQuedan(null);
    };
  }, [activo, ruta, router]);

  const seguir = () => {
    ultimo.current = Date.now();
    setQuedan(null);
  };

  if (!activo || quedan === null) return null;

  return (
    <Dialog open onOpenChange={seguir}>
      {/* Tocar en cualquier parte cuenta como «sigo aquí», no solo el botón. */}
      <DialogContent hideClose size="md" onClick={seguir}>
        <DialogHeader className="pb-5">
          <DialogTitle>¿Sigue ahí?</DialogTitle>
          <DialogDescription>
            Para proteger sus datos, el kiosco volverá al inicio en{" "}
            <span className="pc-numeric font-semibold text-text-primary">{quedan} s</span> y se borrará lo que escribió.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" size="lg" onClick={seguir}>
            Sí, continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

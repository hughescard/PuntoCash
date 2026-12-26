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
    let avisando = false;

    /* Con el aviso abierto cualquier gesto cuenta como «sigo aquí». */
    const tocar = () => {
      ultimo.current = Date.now();
      if (avisando) {
        avisando = false;
        setQuedan(null);
      }
    };
    const id = setInterval(() => {
      const quieto = Date.now() - ultimo.current;
      if (quieto >= REINICIO_MS) {
        clearInterval(id);
        router.replace(INICIO);
      } else if (quieto >= AVISO_MS) {
        avisando = true;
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

  if (!activo || quedan === null) return null;

  return (
    <Dialog open onOpenChange={() => setQuedan(null)}>
      <DialogContent hideClose size="md">
        <DialogHeader className="pb-5">
          <DialogTitle>¿Sigue ahí?</DialogTitle>
          <DialogDescription>
            Para proteger sus datos, el kiosco volverá al inicio en{" "}
            <span className="pc-numeric font-semibold text-text-primary">{quedan} s</span> y se borrará lo que escribió.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" size="lg" onClick={() => setQuedan(null)}>
            Sí, continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

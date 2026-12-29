"use client";

import * as React from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { AlertCircle } from "lucide-react";

import { Input, Label } from "@/components/ui";
import {
  CENTRO_DE_CUBA,
  CENTRO_DE_PROVINCIA,
  DECIMALES_DE_UBICACION,
  leerParDeCoordenadas,
  leerUbicacion,
  MENSAJE_DE_UBICACION,
  redondear,
  type Ubicacion,
} from "@/features/geography/ubicacion";
import { cn } from "@/lib/utils";

/**
 * «Ubicación en el mapa» de una sede: un mapa y los dos campos que de verdad
 * viajan en el formulario, `latitud` y `longitud`.
 *
 * Funciona en los dos sentidos, y los dos llevan al mismo sitio:
 *
 *   · clic en el mapa, o arrastrar el marcador → se escriben los dos campos;
 *   · escribir o pegar en los campos → el marcador se coloca solo. Pegar
 *     «23.139600, -82.383200» en cualquiera de los dos rellena ambos, que es
 *     como lo copian Google Maps y OpenStreetMap.
 *
 * Lo que valida es el servidor (`leerUbicacion`), sea cual sea el camino por
 * el que se rellenó. Aquí se adelanta el mismo mensaje al salir de un campo,
 * para no esperar al envío.
 *
 * El mapa es OpenStreetMap con Leaflet: la API de Google Maps no se puede
 * contratar desde Cuba. Leaflet toca `window` al cargarse, así que se importa
 * dentro del efecto y nunca en el servidor. Si el mapa no carga (sin
 * conexión), los dos campos siguen sirviendo solos.
 *
 * La rueda del ratón no acerca el mapa: dentro de un formulario largo, la
 * rueda es para bajar por la página. Se acerca con + y −, o con doble clic.
 */

const ZOOM_DE_LA_ISLA = 6;
const ZOOM_DE_LA_PROVINCIA = 12;
const ZOOM_DE_LA_SEDE = 17;

/* El marcador de la marca: gota navy con el punto oro (manual §3: el oro como
   acento). El vértice inferior es el punto exacto. */
const PIN = `<svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true"><path d="M18 47C18 47 2 28 2 17a16 16 0 0 1 32 0c0 11-16 30-16 30Z" fill="#0b132b" stroke="#fff" stroke-width="2"/><circle cx="18" cy="17" r="6" fill="#d4af37"/></svg>`;

const texto = (n: number): string => n.toFixed(DECIMALES_DE_UBICACION);

export function SelectorDeUbicacion({
  idBase,
  inicial,
  provincia,
  disabled = false,
  error,
}: {
  /** Prefijo de los ids de la página, como el resto de campos del formulario. */
  idBase: string;
  /** La ubicación guardada, al editar. */
  inicial?: Ubicacion | undefined;
  /** La provincia elegida en el formulario: sin punto marcado, el mapa se abre en su capital. */
  provincia?: string | undefined;
  disabled?: boolean;
  /** El rechazo del servidor, si fue por la ubicación. */
  error?: string | undefined;
}): React.JSX.Element {
  const [latitud, setLatitud] = React.useState(inicial ? texto(inicial.lat) : "");
  const [longitud, setLongitud] = React.useState(inicial ? texto(inicial.lng) : "");
  const [salioDeUnCampo, setSalioDeUnCampo] = React.useState(false);
  const [listo, setListo] = React.useState(false);

  const contenedor = React.useRef<HTMLDivElement>(null);
  const mapa = React.useRef<Leaflet.Map | null>(null);
  const marcador = React.useRef<Leaflet.Marker | null>(null);
  const leaflet = React.useRef<typeof Leaflet | null>(null);

  const lectura = leerUbicacion(latitud, longitud);
  const punto = lectura.ok ? lectura.value : null;
  const puntoActual = React.useRef(punto);
  const provinciaActual = React.useRef(provincia);
  React.useEffect(() => {
    puntoActual.current = punto;
    provinciaActual.current = provincia;
  });

  /* Qué error se ve. Con los dos campos vacíos, solo el del servidor (no se
     riñe a quien aún no ha empezado). Con algo escrito que no vale, el motivo
     de ahora, en cuanto sale del campo o si ya hubo un envío rechazado. Si lo
     escrito ya vale, ninguno: el del servidor quedó atrás. */
  const vacios = !latitud.trim() && !longitud.trim();
  const mensaje = lectura.ok
    ? undefined
    : vacios
      ? error
      : salioDeUnCampo || error
        ? MENSAJE_DE_UBICACION[lectura.motivo]
        : undefined;

  const colocar = React.useCallback((lat: number, lng: number) => {
    setLatitud(texto(redondear(lat)));
    setLongitud(texto(redondear(lng)));
  }, []);

  /* El mapa se crea una vez. */
  React.useEffect(() => {
    let cancelado = false;
    void import("leaflet").then((L) => {
      const nodo = contenedor.current;
      if (cancelado || !nodo) return;
      const p = puntoActual.current;
      const capital = provinciaActual.current ? CENTRO_DE_PROVINCIA[provinciaActual.current] : undefined;
      const centro = p ?? capital ?? CENTRO_DE_CUBA;
      const zoom = p ? ZOOM_DE_LA_SEDE : capital ? ZOOM_DE_LA_PROVINCIA : ZOOM_DE_LA_ISLA;

      const m = L.map(nodo, { scrollWheelZoom: false, zoomSnap: 1 }).setView([centro.lat, centro.lng], zoom);
      m.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng.wrap();
        colocar(lat, lng);
      });

      leaflet.current = L;
      mapa.current = m;
      setListo(true);
    });
    return () => {
      cancelado = true;
      mapa.current?.remove();
      mapa.current = null;
      marcador.current = null;
    };
  }, [colocar]);

  /* El marcador sigue a los campos: de ahí sale, sea cual sea el camino. */
  const lat = punto?.lat;
  const lng = punto?.lng;
  React.useEffect(() => {
    const m = mapa.current;
    const L = leaflet.current;
    if (!listo || !m || !L) return;
    if (lat === undefined || lng === undefined) {
      marcador.current?.remove();
      marcador.current = null;
      return;
    }
    if (marcador.current) {
      marcador.current.setLatLng([lat, lng]);
    } else {
      const nuevo = L.marker([lat, lng], {
        draggable: true,
        keyboard: false,
        icon: L.divIcon({ html: PIN, className: "pc-mapa-pin", iconSize: [36, 48], iconAnchor: [18, 47] }),
      }).addTo(m);
      nuevo.on("dragend", () => {
        const { lat: a, lng: b } = nuevo.getLatLng().wrap();
        colocar(a, b);
      });
      marcador.current = nuevo;
    }
    /* Escrito a mano, o marcado desde lejos: se acerca para que se vea dónde quedó. */
    if (m.getZoom() < ZOOM_DE_LA_SEDE - 2 || !m.getBounds().contains([lat, lng])) {
      m.setView([lat, lng], ZOOM_DE_LA_SEDE);
    }
  }, [listo, lat, lng, colocar]);

  React.useEffect(() => {
    if (marcador.current) {
      if (disabled) marcador.current.dragging?.disable();
      else marcador.current.dragging?.enable();
    }
  }, [disabled, lat, lng]);

  /* Elegir provincia lleva el mapa a su capital, mientras no haya punto. */
  React.useEffect(() => {
    const m = mapa.current;
    if (!listo || !m || puntoActual.current || !provincia) return;
    const capital = CENTRO_DE_PROVINCIA[provincia];
    if (capital) m.setView([capital.lat, capital.lng], ZOOM_DE_LA_PROVINCIA);
  }, [listo, provincia]);

  const escribir =
    (fijar: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      const valor = e.currentTarget.value;
      const par = leerParDeCoordenadas(valor);
      if (par) {
        setLatitud(String(par.lat));
        setLongitud(String(par.lng));
        return;
      }
      fijar(valor);
    };

  const ids = {
    titulo: `${idBase}-ubicacion`,
    ayuda: `${idBase}-ubicacion-ayuda`,
    ayudaCampos: `${idBase}-ubicacion-campos`,
    error: `${idBase}-ubicacion-error`,
    latitud: `${idBase}-latitud`,
    longitud: `${idBase}-longitud`,
  };
  const describe = mensaje ? ids.error : ids.ayudaCampos;

  return (
    <div role="group" aria-labelledby={ids.titulo} aria-describedby={ids.ayuda} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span id={ids.titulo} className="text-label text-text-primary">
          Ubicación en el mapa
          <span className="ml-1 text-error" aria-hidden="true">
            *
          </span>
        </span>
        <p id={ids.ayuda} className="text-caption text-text-secondary">
          Haz clic donde está la puerta de la sede; para afinar, arrastra el marcador.
        </p>
      </div>

      <div
        className={cn(
          "pc-mapa relative h-[380px] overflow-hidden rounded-control border bg-surface-subtle max-sm:h-[280px]",
          mensaje ? "border-2 border-error" : "border-border-control",
        )}
      >
        <div ref={contenedor} className="absolute inset-0" />
        {!listo ? (
          <p className="absolute inset-0 grid place-items-center text-body-sm text-text-secondary">Cargando el mapa…</p>
        ) : null}
        {listo && !punto ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-[500] -translate-x-1/2 -translate-y-1/2 rounded-control bg-primary/90 px-4 py-2.5 text-body-sm font-medium text-primary-foreground"
          >
            Haz clic donde está la sede
          </p>
        ) : null}
      </div>

      {mensaje ? (
        <p id={ids.error} role="alert" className="flex items-start gap-1.5 text-caption text-error-foreground">
          <AlertCircle className="mt-px size-4 shrink-0" aria-hidden="true" />
          <span>{mensaje}</span>
        </p>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={ids.latitud} required>
            Latitud
          </Label>
          <Input
            id={ids.latitud}
            name="latitud"
            inputMode="decimal"
            autoComplete="off"
            value={latitud}
            onChange={escribir(setLatitud)}
            onBlur={() => setSalioDeUnCampo(true)}
            disabled={disabled}
            invalid={Boolean(mensaje)}
            aria-required
            aria-describedby={describe}
            className="pc-numeric"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={ids.longitud} required>
            Longitud
          </Label>
          <Input
            id={ids.longitud}
            name="longitud"
            inputMode="decimal"
            autoComplete="off"
            value={longitud}
            onChange={escribir(setLongitud)}
            onBlur={() => setSalioDeUnCampo(true)}
            disabled={disabled}
            invalid={Boolean(mensaje)}
            aria-required
            aria-describedby={describe}
            className="pc-numeric"
          />
        </div>
      </div>
      <p id={ids.ayudaCampos} className="text-caption text-text-secondary">
        Se rellenan solas al marcar el mapa. Si las escribes o las pegas («23.139600, -82.383200»), el marcador se
        coloca solo.
      </p>
    </div>
  );
}

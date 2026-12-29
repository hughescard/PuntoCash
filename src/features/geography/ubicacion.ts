/**
 * La UBICACIÓN de una sede en el mapa: latitud y longitud en grados decimales
 * (WGS 84, la de cualquier GPS o mapa web).
 *
 * Existe porque Remmitte la necesita para cada punto de pago de la red, y
 * hasta ahora no se le mandaba en ningún caso. La dirección escrita no
 * basta: es texto libre («Calle 23 esq. a L») y no se puede situar sin
 * interpretarla.
 *
 * Se guarda con 6 decimales (unos 10 cm): más precisión no significa nada
 * para una puerta, y menos (4 decimales, unos 11 m) puede caer en la acera
 * de enfrente.
 *
 * La validación la hace el servidor con `leerUbicacion`; el mapa del
 * formulario solo ayuda a rellenar los dos campos.
 */

export interface Ubicacion {
  lat: number;
  lng: number;
}

export const DECIMALES_DE_UBICACION = 6;

/**
 * El rectángulo que contiene Cuba entera, Isla de la Juventud y cayos
 * incluidos, con algo de margen. No es la costa: no dice si el punto cae en
 * tierra, solo descarta lo que no puede ser una sede de la red.
 */
export const LIMITES_DE_CUBA = { sur: 19.5, norte: 23.6, oeste: -85.2, este: -73.9 } as const;

/** Centro del mapa cuando aún no hay punto ni provincia: la isla entera. */
export const CENTRO_DE_CUBA: Ubicacion = { lat: 21.6, lng: -79.5 };

/**
 * Dónde se abre el mapa al elegir una provincia (su capital), para no tener
 * que buscar la sede desde la vista de la isla entera.
 */
export const CENTRO_DE_PROVINCIA: Readonly<Record<string, Ubicacion>> = {
  "Pinar del Río": { lat: 22.4175, lng: -83.6981 },
  Artemisa: { lat: 22.8136, lng: -82.7597 },
  "La Habana": { lat: 23.1136, lng: -82.3666 },
  Mayabeque: { lat: 22.9614, lng: -82.1511 },
  Matanzas: { lat: 23.0411, lng: -81.5775 },
  Cienfuegos: { lat: 22.1461, lng: -80.4364 },
  "Villa Clara": { lat: 22.4069, lng: -79.9647 },
  "Sancti Spíritus": { lat: 21.9297, lng: -79.4425 },
  "Ciego de Ávila": { lat: 21.8400, lng: -78.7619 },
  Camagüey: { lat: 21.3808, lng: -77.9169 },
  "Las Tunas": { lat: 20.9617, lng: -76.9511 },
  Holguín: { lat: 20.8872, lng: -76.2631 },
  Granma: { lat: 20.3792, lng: -76.6433 },
  "Santiago de Cuba": { lat: 20.0247, lng: -75.8219 },
  Guantánamo: { lat: 20.1444, lng: -75.2092 },
  "Isla de la Juventud": { lat: 21.8833, lng: -82.8000 },
};

export function redondear(valor: number): number {
  const f = 10 ** DECIMALES_DE_UBICACION;
  return Math.round(valor * f) / f;
}

export function dentroDeCuba({ lat, lng }: Ubicacion): boolean {
  const l = LIMITES_DE_CUBA;
  return lat >= l.sur && lat <= l.norte && lng >= l.oeste && lng <= l.este;
}

/** Acepta coma o punto decimal; vacío o con letras, `null`. */
export function leerCoordenada(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!/^-?\d{1,3}(\.\d+)?$/.test(limpio)) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

/**
 * «23.139600, -82.383200» pegado tal como lo copia un mapa web (Google Maps,
 * OpenStreetMap). `null` si no son dos números separados por coma o espacio.
 */
export function leerParDeCoordenadas(texto: string): Ubicacion | null {
  const m = texto.trim().match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  return { lat: Number(m[1]), lng: Number(m[2]) };
}

export type UbicacionInvalida = "vacia" | "incompleta" | "mal-escrita" | "fuera-de-cuba";

export type LecturaDeUbicacion = { ok: true; value: Ubicacion } | { ok: false; motivo: UbicacionInvalida };

/** Lo que llega del formulario (`latitud`, `longitud`) → una ubicación válida, o por qué no lo es. */
export function leerUbicacion(latitud: string, longitud: string): LecturaDeUbicacion {
  const a = latitud.trim();
  const b = longitud.trim();
  if (!a && !b) return { ok: false, motivo: "vacia" };
  if (!a || !b) return { ok: false, motivo: "incompleta" };
  const lat = leerCoordenada(a);
  const lng = leerCoordenada(b);
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { ok: false, motivo: "mal-escrita" };
  const value = { lat: redondear(lat), lng: redondear(lng) };
  if (!dentroDeCuba(value)) return { ok: false, motivo: "fuera-de-cuba" };
  return { ok: true, value };
}

export const MENSAJE_DE_UBICACION: Record<UbicacionInvalida, string> = {
  vacia: "Marca en el mapa dónde está la sede.",
  incompleta: "Faltan la latitud o la longitud. Marca la sede en el mapa.",
  "mal-escrita": "Escribe la latitud y la longitud en grados decimales, por ejemplo 23.139600 y -82.383200.",
  "fuera-de-cuba": "Ese punto queda fuera de Cuba.",
};

/** «23.139600, -82.383200»: siempre con 6 decimales, para que se lea igual en todas partes. */
export function textoDeUbicacion(u: Ubicacion): string {
  return `${u.lat.toFixed(DECIMALES_DE_UBICACION)}, ${u.lng.toFixed(DECIMALES_DE_UBICACION)}`;
}

/** Enlace para comprobar el punto en un mapa público, desde la ficha. */
export function enlaceDeMapa(u: Ubicacion): string {
  return `https://www.openstreetmap.org/?mlat=${u.lat}&mlon=${u.lng}#map=18/${u.lat}/${u.lng}`;
}

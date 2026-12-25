import localFont from "next/font/local";

/**
 * Cousine, de ancho fijo: la letra del comprobante térmico (FR-PRINT-8). Va en
 * el repositorio, y no en Google Fonts, para que el papel salga igual en
 * cualquier caja. Licencia en la misma carpeta.
 */
export const letraDeTicket = localFont({
  src: [
    { path: "../../../../../assets/fuentes/cousine/cousine-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../../../../assets/fuentes/cousine/cousine-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-ticket",
  display: "block",
  preload: false,
  /* Sin la Arial ajustada que Next añade de reserva: no es de ancho fijo. La reserva está en `.pc-ticket`. */
  adjustFontFallback: false,
});

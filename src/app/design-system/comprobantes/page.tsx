import type { Metadata } from "next";

import { ComprobantesDeMuestra } from "./comprobantes-de-muestra";

export const metadata: Metadata = {
  title: "Comprobantes",
  description: "Previsualización interna de los comprobantes térmicos de PuntoCash.",
  robots: { index: false, follow: false },
};

/**
 * Ruta interna de desarrollo — los comprobantes térmicos de 58 mm.
 *
 * Pinta, con datos de ejemplo, el mismo componente que imprime Worker, uno
 * por servicio. En pantalla se ven a escala para leerlos; «Tamaño
 * real» los deja a 58 mm. No forma parte de ningún producto — ver
 * `src/app/ARCHITECTURE.md`.
 */
export default function ComprobantesPage() {
  return <ComprobantesDeMuestra />;
}

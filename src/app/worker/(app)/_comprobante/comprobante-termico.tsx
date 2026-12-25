"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import type { Comprobante, DatosDeSede, Linea as DatosDeLinea } from "./comprobante";
import { letraDeTicket } from "./letra-de-ticket";

/**
 * EL COMPROBANTE TÉRMICO — una tira de 58 mm con aspecto de ticket clásico:
 * letra de ancho fijo, negro sobre blanco y líneas dobles alrededor de la
 * cuenta (FR-PRINT-3 a 8). Solo el logotipo lleva la tipografía de la marca.
 *
 * Al imprimir salen dos copias iguales, cada una en su página para que la
 * impresora corte entre ellas.
 *
 * Los estilos están en `globals.css` (`.pc-ticket`, `.pc-comprobante-impreso`).
 */

export function ComprobanteTermico({
  comprobante,
  sede,
  copias = 1,
  className,
}: {
  comprobante: Comprobante;
  sede: DatosDeSede;
  copias?: number;
  className?: string;
}): React.JSX.Element {
  return (
    <div className={cn("pc-tickets", letraDeTicket.variable, className)}>
      {Array.from({ length: copias }, (_, i) => (
        <TiraDeComprobante key={i} comprobante={comprobante} sede={sede} />
      ))}
    </div>
  );
}

/**
 * Lo que se manda a la impresora. Va directo en `<body>`, fuera de la
 * aplicación, y en papel es lo único que sale: el resto de la página no ocupa
 * papel del rollo. En pantalla no se ve.
 */
export function ComprobanteParaImprimir({
  comprobante,
  sede,
}: {
  comprobante: Comprobante;
  sede: DatosDeSede;
}): React.JSX.Element | null {
  /* `document.body` solo existe en el navegador: en el servidor no se pinta. */
  const enElNavegador = React.useSyncExternalStore(sinSuscripcion, () => true, () => false);

  /* El papel no se ve en pantalla, así que el navegador no pediría su letra
     hasta imprimir, y la primera impresión saldría con otra. Se pide antes. */
  React.useEffect(() => {
    const { fontFamily } = letraDeTicket.style;
    for (const peso of [400, 700]) {
      /* Si no llega, el papel sale con la letra de reserva. */
      document.fonts.load(`${peso} 10px ${fontFamily}`).catch(() => undefined);
    }
  }, []);

  if (!enElNavegador) return null;
  return createPortal(
    <div className="pc-comprobante-impreso" aria-hidden="true">
      <ComprobanteTermico comprobante={comprobante} sede={sede} copias={2} />
    </div>,
    document.body,
  );
}

const sinSuscripcion = () => () => {};

function TiraDeComprobante({ comprobante: c, sede }: { comprobante: Comprobante; sede: DatosDeSede }) {
  return (
    <article className="pc-ticket" aria-label="Comprobante">
      <header className="pc-ticket__cabecera">
        <Logo variant="mono" size="md" className="pc-ticket__logo" />
        <p>{sede.nombre}</p>
        <p>{sede.direccion}</p>
        {/* Si no cabe en un renglón, se parte entre el municipio y la provincia. */}
        <p>
          {sede.localidad.split(", ").map((parte, i, partes) => (
            <React.Fragment key={parte}>
              <span className="inline-block">{i < partes.length - 1 ? `${parte},` : parte}</span>{" "}
            </React.Fragment>
          ))}
        </p>
        <p>Tel. {sede.telefono}</p>
      </header>

      <Regla doble />

      <p className="pc-ticket__titulo">{c.titulo}</p>
      <Lineas lineas={c.datos} />

      <Regla />

      {c.codigoDelGiro ? (
        <>
          <div className="pc-ticket__giro">
            <p className="pc-ticket__rotulo">Código del giro</p>
            <p className="pc-ticket__giro-codigo">{c.codigoDelGiro}</p>
            <p>Para cobrar, el beneficiario debe dar este código</p>
          </div>
          <Regla />
        </>
      ) : null}

      <div className="pc-ticket__quien">
        <Lineas lineas={c.referencias} />
        {c.personas.map((p) => (
          <div key={p.titulo}>
            <p className="pc-ticket__rotulo">{p.titulo}</p>
            <p className="pc-ticket__nombre">{p.nombre}</p>
            <p>{p.documento}</p>
          </div>
        ))}
      </div>

      <Regla doble />

      <Lineas lineas={c.cuenta} />
      <dl className="pc-ticket__total">
        <dt>{c.total.etiqueta}</dt>
        {c.total.valores.map((v) => (
          <dd key={v}>{v}</dd>
        ))}
      </dl>
      <Lineas lineas={c.liquidacion} />

      <Regla doble />

      <p className="pc-ticket__pie">Gracias por su visita</p>
    </article>
  );
}

/** «Etiqueta ...... valor». Si no caben en un renglón, el valor baja al siguiente. */
function Lineas({ lineas }: { lineas: readonly DatosDeLinea[] }) {
  if (lineas.length === 0) return null;
  return (
    <dl>
      {lineas.map((l) => (
        <div key={l.etiqueta} className="pc-ticket__linea">
          <dt>{l.etiqueta}</dt>
          <dd>{l.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function Regla({ doble = false }: { doble?: boolean }) {
  return <hr className={cn("pc-ticket__regla", doble && "pc-ticket__regla--doble")} />;
}

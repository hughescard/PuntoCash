/**
 * Carné de identidad cubano: exactamente 11 dígitos.
 *
 * Es el documento con el que el beneficiario de un giro lo cobra, y el
 * proveedor (Remmitte) rechaza cualquier otro. Se quitan los espacios del
 * principio y del final; letras, guiones o espacios en medio no valen.
 * FRD de Worker **FR-GE-3**; FRD de Autoservicio **FR-AS-GE-3**.
 */

export const MENSAJE_CARNE_DE_IDENTIDAD = "El carné de identidad tiene 11 dígitos.";

const CARNE = /^\d{11}$/;

/** `undefined` si vale; el mensaje del error si no. Vacío es «obligatorio». */
export function errorDeCarneDeIdentidad(valor: string): string | undefined {
  const limpio = valor.trim();
  if (!limpio) return "Este dato es obligatorio.";
  return CARNE.test(limpio) ? undefined : MENSAJE_CARNE_DE_IDENTIDAD;
}

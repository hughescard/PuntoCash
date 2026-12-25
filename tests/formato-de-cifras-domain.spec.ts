import { expect, test } from "@playwright/test";

import { formatAmount, formatAppliedRateLine, formatMoney, formatSignedAmount, formatTasa, leerCifra, parseAmountInput } from "../src/lib/format";
import { formatoDeDenominacion } from "../src/features/caja/billetes";
import { porcentaje } from "../src/lib/formato-de-tarifa";

/**
 * Una sola forma de escribir las cifras en todo PuntoCash: coma para los
 * miles, punto para los decimales y el código de la moneda detrás. Y al leer
 * lo que se teclea, ninguna de las dos costumbres cambia el importe.
 */

test.describe("cómo se escribe", () => {
  test("importes: miles con coma, decimales con punto y la moneda detrás", () => {
    expect(formatMoney({ amount: 1250, currency: "USD" })).toBe("1,250.00 USD");
    expect(formatAmount(1234567.5)).toBe("1,234,567.50");
    expect(formatAmount(999.9)).toBe("999.90");
    expect(formatSignedAmount(-2500)).toBe("−2,500.00");
  });

  test("tasas: dos decimales, y hasta cuatro solo si hacen falta", () => {
    expect(formatTasa(318)).toBe("318.00");
    expect(formatTasa(318.525)).toBe("318.525");
    expect(formatAppliedRateLine("USD", "CUP", 318)).toBe("1 USD = 318.00 CUP");
  });

  test("denominaciones y porcentajes, sin ceros de más", () => {
    expect(formatoDeDenominacion(1000)).toBe("1,000");
    expect(formatoDeDenominacion(0.25)).toBe("0.25");
    expect(porcentaje(1.5)).toBe("1.5 %");
    expect(porcentaje(2)).toBe("2 %");
  });
});

test.describe("cómo se lee lo que se teclea", () => {
  test("un importe vale lo mismo con las dos costumbres", () => {
    for (const t of ["1,250.50", "1.250,50", "1250.50", "1250,50"]) expect(parseAmountInput(t), t).toBe(1250.5);
    for (const t of ["1,250", "1.250", "1250"]) expect(parseAmountInput(t), t).toBe(1250);
  });

  test("tasas, rangos, tarifas y límites: la coma de miles no es un decimal", () => {
    const casos: [string, number][] = [
      ["1,250", 1250],
      ["1,250.50", 1250.5],
      ["1.250,50", 1250.5],
      ["1,250,000", 1250000],
      ["1.250.000", 1250000],
      ["318.5", 318.5],
      ["318,5", 318.5],
      ["318.525", 318.525],
      ["0,0031", 0.0031],
      ["0,250", 0.25],
      [" 10 000 ", 10000],
      ["-5", -5],
    ];
    for (const [texto, vale] of casos) expect(leerCifra(texto), texto).toBe(vale);
  });

  test("lo que no es una cifra no se adivina", () => {
    for (const t of ["", "  ", "abc", "12a", ",", "1,25,0", "12,50.5", "1.2.3"]) expect(leerCifra(t), t).toBeNaN();
  });
});

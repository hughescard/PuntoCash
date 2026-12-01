import { test, expect } from "./worker-fixture";
import { type Page } from "@playwright/test";

/*
 * «Recibir un importe» cuando lo que tendría que entregar el cliente no se
 * cobra en billetes (PUNTOCASH-328, decisión del 1/12/2026): se dice la cifra
 * exacta, por qué no se puede cobrar, y se ofrecen las cifras cercanas que la
 * caja puede servir. Hasta elegir una no se continúa.
 *
 * El cliente paga en CUP (la moneda más pequeña es 1 CUP) y quiere recibir
 * USD: 2,14 USD a 326 CUP/USD son 697,64 CUP, que no se cobran exactos.
 */

async function pedirRecibir(page: Page, monto: string) {
  await page.goto("/worker/caja");
  await page.getByRole("link", { name: "Nueva operación" }).click();
  await page.getByRole("link", { name: /Cambio de moneda/ }).click();
  await page.getByLabel("Moneda origen").click();
  await page.getByRole("option", { name: /^CUP/ }).click();
  await page.getByLabel("Moneda destino").click();
  await page.getByRole("option", { name: /^USD/ }).click();
  await page.getByText("Recibir un importe").click();
  const recibir = page.getByLabel("Monto a recibir", { exact: true });
  await recibir.fill(monto);
  await recibir.blur();
}

test.describe("Recibir un importe que no se cobra exacto", () => {
  test.use({ conCambio: true, fondos: { CUP: 500_000, USD: 1_000 } });

  test("ofrece las cifras cercanas que la caja puede servir y no deja continuar hasta elegir una", async ({ page }) => {
    await pedirRecibir(page, "2,14");
    await expect(page.getByText(/No se pueden cobrar .* CUP exactos/)).toBeVisible();
    await expect(page.getByText(/La moneda más pequeña de CUP es de 1,00 CUP/)).toBeVisible();
    const opciones = page.getByRole("radiogroup", { name: "Cifra que entrega el cliente" }).getByRole("radio");
    await expect(opciones).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeDisabled();

    await opciones.first().click();
    await expect(opciones.first()).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("Monto a entregar (calculado)")).not.toHaveValue("—");
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeEnabled();
  });

  test("si la cifra exacta ya se cobra en billetes, no hay aviso ni nada que elegir", async ({ page }) => {
    await pedirRecibir(page, "1");
    await expect(page.getByLabel("Monto a entregar (calculado)")).toHaveValue(/\d/);
    await expect(page.getByText(/No se pueden cobrar/)).toBeHidden();
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeEnabled();
  });
});

test.describe("Recibir un importe que la caja no puede servir", () => {
  test.use({ conCambio: true, fondos: { CUP: 500_000 }, monedas: ["USD"] });

  test("si la caja no puede servir ninguna cifra, lo dice desde el principio y no deja continuar", async ({ page }) => {
    await pedirRecibir(page, "2,14");
    await expect(page.getByText("La caja no puede servir este cambio")).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Cifra que entrega el cliente" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Continuar", exact: true })).toBeDisabled();
  });
});

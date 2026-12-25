import { test, expect } from "./worker-fixture";

/*
 * El comprobante térmico de 58 mm (FRD de Worker 2.13, FR-PRINT-1 a 8).
 *
 * Vive fuera de la aplicación, directo en <body>, y solo se ve al imprimir.
 * Al imprimir es lo único que se ve: el resto de la página no gasta papel.
 */

test.use({ historial: true });

const EXCHANGE_CODE = "PC-260818-005004";

const papel = (page: import("@playwright/test").Page) => page.locator("body > .pc-comprobante-impreso");

test.describe("comprobante térmico", () => {
  test("en pantalla no se ve; al imprimir sale solo él, con dos copias", async ({ page }) => {
    await page.goto(`/worker/operaciones/${EXCHANGE_CODE}`);
    await expect(page.getByRole("button", { name: "Imprimir comprobante" })).toBeEnabled();
    await expect(papel(page)).toHaveCount(1);
    await expect(papel(page)).toBeHidden();

    await page.emulateMedia({ media: "print" });
    await expect(papel(page)).toBeVisible();
    await expect(page.getByRole("main")).toBeHidden();
    await expect(papel(page).locator(".pc-ticket")).toHaveCount(2);
  });

  test("cambio de moneda: logo, sede, servicio y cuenta, en dos copias iguales", async ({ page }) => {
    await page.goto(`/worker/operaciones/${EXCHANGE_CODE}`);
    await page.emulateMedia({ media: "print" });
    const primera = papel(page).locator(".pc-ticket").nth(0);
    const segunda = papel(page).locator(".pc-ticket").nth(1);

    for (const texto of ["PuntoCash Vedado", "Tel. +53 7 838 1234", "Cambio de moneda", EXCHANGE_CODE, "18/08/2026 10:00", "Trabajador", "Juan Pérez", "1,000.00 USD", "1 USD = 0.9200 EUR", "Caja 03"]) {
      await expect(primera.getByText(texto, { exact: true })).toBeVisible();
    }
    await expect(primera.locator(".pc-ticket__total dd")).toHaveText(["920.00 EUR"]);
    await expect(primera.locator(".pc-ticket__logo")).toBeVisible();
    expect(await segunda.innerText()).toBe(await primera.innerText());
  });

  test("cobro de remesa: cada código con su etiqueta", async ({ page }) => {
    await page.goto("/worker/operaciones/PC-260818-005006");
    await page.emulateMedia({ media: "print" });
    const ticket = papel(page).locator(".pc-ticket").first();
    for (const texto of ["Cobro de remesa", "Operación", "PC-260818-005006", "Remesa", "Beneficiario", "Entregado", "Gracias por su visita"]) {
      await expect(ticket.getByText(texto, { exact: true })).toBeVisible();
    }
  });

  test("una operación que no se completó no tiene comprobante", async ({ page }) => {
    await page.goto("/worker/operaciones");
    await page.locator("tbody tr").filter({ hasText: "Ana Ruiz" }).getByRole("link").first().click();
    await expect(page.getByText("Solo las operaciones completadas tienen comprobante.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Imprimir comprobante" })).toHaveCount(0);
    await expect(papel(page)).toHaveCount(0);
  });
});

import { expect, test } from "@playwright/test";

import { MARTA, signInAsAdmin } from "./admin-helpers";

test("la lista va de 25 en 25, conserva los filtros y vuelve a la primera página al filtrar", async ({ page }) => {
  await signInAsAdmin(page, MARTA);
  await page.goto("/admin/operaciones");
  const main = page.getByRole("main");
  const filas = main.locator("tbody tr");
  const paginas = main.getByRole("navigation", { name: "Paginación" });
  await expect(main.getByText(/^1–25 de \d+ operaciones$/)).toBeVisible();
  await expect(filas).toHaveCount(25);

  await paginas.getByRole("button", { name: "Siguiente" }).click();
  await expect(main.getByText(/^26–50 de \d+ operaciones$/)).toBeVisible();
  /* Se lee desde arriba, no desde el pie. */
  await expect(filas.first()).toBeInViewport();

  /* Con 50 por página, la fila 26 sigue a la vista: cae en la primera. */
  await main.getByLabel("Filas por página").selectOption("50");
  await expect(main.getByText(/^1–50 de \d+ operaciones$/)).toBeVisible();
  await paginas.getByRole("button", { name: "2", exact: true }).click();
  await expect(main.getByText(/^51–100 de /)).toBeVisible();

  await main.getByLabel("Servicio").selectOption({ index: 1 });
  await expect(main.getByText(/^1–\d+ de \d+ operaci/)).toBeVisible();
});

test("la notificación no se va sola ni al cambiar de pantalla: la cierra la ✕", async ({ page }) => {
  await signInAsAdmin(page, MARTA);
  await page.clock.install();
  await page.goto("/admin/tasas/sede-vedado");
  await page.getByRole("button", { name: "Acciones de EUR" }).click();
  await page.getByRole("menuitem", { name: "Cambiar la tasa de EUR" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel(/^Compra/).fill("341");
  await dialogo.getByRole("button", { name: "Revisar el cambio" }).click();
  await dialogo.getByRole("button", { name: "Confirmar la tasa" }).click();

  const aviso = page.getByRole("region", { name: "Notificaciones" }).getByText("Tasa guardada");
  await expect(aviso).toBeVisible();
  await expect(dialogo).toBeHidden();
  await page.clock.fastForward("05:00");
  await expect(aviso).toBeVisible();
  await page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: "Monedas", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/monedas/);
  await expect(aviso).toBeVisible();

  await page.getByRole("button", { name: "Cerrar la notificación «Tasa guardada»" }).click();
  await expect(aviso).toBeHidden();
});

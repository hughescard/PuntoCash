import { expect, test } from "@playwright/test";

import { MARTA, signInAsAdmin } from "./admin-helpers";

/* Un navegador en inglés escribiría el 5 de diciembre como 12/05/2026. */
test.use({ locale: "en-US" });

test("la fecha se escribe y se lee DD/MM/AAAA, también con el navegador en inglés", async ({ page }) => {
  await signInAsAdmin(page, MARTA);
  await page.goto("/admin/jornadas");
  const main = page.getByRole("main");
  const desde = main.getByLabel("Desde");
  await expect(desde).toHaveValue(/^\d{2}\/\d{2}\/\d{4}$/);

  /* Solo con los números: las barras las pone el campo. */
  await desde.fill("");
  await desde.pressSequentially("05122026");
  await expect(desde).toHaveValue("05/12/2026");
  await expect(page).toHaveURL(/desde=2026-12-05/);

  /* Un día que no existe se dice, y no cambia el filtro. */
  await desde.fill("31/02/2026");
  await desde.blur();
  await expect(main.getByText("Escribe la fecha así: 05/12/2026.")).toBeVisible();
  await expect(page).toHaveURL(/desde=2026-12-05/);

  /* Los atajos cambian las dos fechas y quitan el error. */
  const atajos = main.getByRole("group", { name: "Atajos de fecha" });
  await atajos.getByRole("button", { name: "Este mes" }).click();
  await expect(desde).toHaveValue(/^01\/\d{2}\/\d{4}$/);
  await expect(main.getByText("Escribe la fecha así: 05/12/2026.")).toBeHidden();
  await atajos.getByRole("button", { name: "Hoy" }).click();
  await expect(atajos.getByRole("button", { name: "Hoy" })).toHaveAttribute("aria-pressed", "true");
  await expect(desde).toHaveValue(await main.getByLabel("Hasta").inputValue());
});

import { expect, test, type Page } from "@playwright/test";

import { signInAsSuperAdmin } from "./super-admin-helpers";

/**
 * Debajo de 1280 los listados de Super administración son tarjetas en dos
 * columnas. Una tarjeta que queda sola en su fila —la única, o la última de un
 * número impar— ocupa las dos: si no, la mitad derecha de la pantalla queda
 * vacía y parece rota o a medio cargar.
 */

const LISTADOS = ["/super-admin/sedes", "/super-admin/operadores", "/super-admin/trabajadores", "/super-admin/equipos"];

/** Anchos de la lista visible y de cada una de sus tarjetas. */
async function anchos(page: Page): Promise<{ lista: number; tarjetas: number[] }> {
  const lista = page.locator("main ul.grid:visible").first();
  await expect(lista).toBeVisible();
  return lista.evaluate((ul) => ({
    lista: ul.getBoundingClientRect().width,
    tarjetas: [...ul.children].map((li) => li.getBoundingClientRect().width),
  }));
}

test.describe("tarjetas en dos columnas a 1024", () => {
  test.use({ viewport: { width: 1024, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await signInAsSuperAdmin(page);
  });

  for (const ruta of LISTADOS) {
    test(`${ruta}: ninguna fila deja la mitad derecha vacía`, async ({ page }) => {
      await page.goto(ruta);
      const { lista, tarjetas } = await anchos(page);
      expect(tarjetas.length).toBeGreaterThan(0);
      const sola = tarjetas.length % 2 === 1 ? tarjetas.length - 1 : -1;
      tarjetas.forEach((ancho, i) => {
        if (i === sola) expect(ancho).toBeGreaterThan(lista - 2);
        else expect(ancho).toBeLessThan(lista * 0.6);
      });
    });
  }
});

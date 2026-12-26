import { expect, test } from "./worker-fixture";
import { MARTA, signInAsAdmin } from "./admin-helpers";

/**
 * Bloqueo por inactividad: a los 10 minutos se tapa la pantalla y se pide solo
 * la contraseña. Lo que estaba a medias sigue ahí.
 */
test.describe("bloqueo por inactividad · Worker", () => {
  test.use({ conCambio: true, fondos: { CUP: 500_000, USD: 3_850 } });

  test("se bloquea a los 10 minutos y al volver la operación sigue como estaba", async ({ page, puesto }) => {
    void puesto;
    await page.clock.install();
    await page.goto("/worker/nueva-operacion/cambio-moneda");
    const monto = page.getByLabel("Monto a entregar");
    await monto.fill("120");

    await page.clock.fastForward("09:30");
    await expect(page.getByRole("heading", { name: "Pantalla bloqueada" })).toBeHidden();
    await page.clock.fastForward("00:40");
    const candado = page.getByRole("dialog", { name: "Pantalla bloqueada" });
    await expect(candado).toBeVisible();

    /* Ni Escape ni el fondo la abren. */
    await page.keyboard.press("Escape");
    await page.mouse.click(5, 5);
    await expect(candado).toBeVisible();

    const contrasena = candado.getByLabel("Contraseña", { exact: true });
    await contrasena.fill("otra-cosa");
    await candado.getByRole("button", { name: "Desbloquear" }).click();
    await expect(candado.getByText("La contraseña no es correcta. Quedan 4 intentos.")).toBeVisible();

    await contrasena.fill("puntocash");
    await candado.getByRole("button", { name: "Desbloquear" }).click();
    await expect(candado).toBeHidden();
    await expect(monto).toHaveValue(/120/);
  });

  test("recargar no la desbloquea, y usar la pantalla la mantiene abierta", async ({ page, puesto }) => {
    void puesto;
    await page.clock.install();
    await page.goto("/worker/caja");
    await page.getByRole("heading", { name: "Caja", level: 1 }).waitFor();
    await page.clock.fastForward("08:00");
    await page.mouse.move(300, 300);
    await page.mouse.move(320, 320);
    await page.clock.fastForward("08:00");
    const candado = page.getByRole("dialog", { name: "Pantalla bloqueada" });
    await expect(candado).toBeHidden();

    await page.clock.fastForward("02:30");
    await expect(candado).toBeVisible();
    await expect.poll(async () => (await page.context().cookies()).some((c) => c.name === "pc_bloqueo")).toBe(true);
    await page.reload();
    await expect(candado).toBeVisible();
    await candado.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/worker\/login$/);
  });
});

test("bloqueo por inactividad · Admin: cinco contraseñas equivocadas cierran la sesión", async ({ page }) => {
  await signInAsAdmin(page, MARTA);
  await page.clock.install();
  await page.goto("/admin/inicio");
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.clock.fastForward("10:10");
  const candado = page.getByRole("dialog", { name: "Pantalla bloqueada" });
  for (let i = 4; i >= 1; i -= 1) {
    await candado.getByLabel("Contraseña", { exact: true }).fill("no-es");
    await candado.getByRole("button", { name: "Desbloquear" }).click();
    await expect(candado.getByText(i === 1 ? "Queda 1 intento." : `Quedan ${i} intentos.`, { exact: false })).toBeVisible();
  }
  await candado.getByLabel("Contraseña", { exact: true }).fill("no-es");
  await candado.getByRole("button", { name: "Desbloquear" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

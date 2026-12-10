import { expect, test } from "@playwright/test";
import { enterWorkspace } from "./fixtures";

test("capturas del dashboard y catalogos con registros de Supabase", async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  await enterWorkspace(page);
  await expect(page.locator(".recharts-area").first()).toBeVisible();
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(page.viewportSize()?.width);
    await page.screenshot({
      path: "screenshots/" + name + "-" + info.project.name + ".png",
      animations: "disabled",
      caret: "initial",
    });
  };
  await capture("dashboard");
  for (const [path, title] of [
    ["propietarios", "Propietarios"],
    ["vehiculos", "Vehiculos"],
    ["mecanicos", "Mecanicos"],
    ["servicios", "Servicios"],
  ]) {
    await page.goto("/gestion/" + path);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("table", { name: title })).toBeVisible();
    await capture(path);
  }
  if (info.project.name === "1440x900") {
    for (const [path, title] of [
      ["ordenes?vista=tablero", "Ordenes de trabajo"],
      ["agenda", "Agenda"],
      ["presupuestos", "Cotizaciones"],
      ["facturacion", "Facturacion"],
      ["repuestos", "Repuestos"],
      ["proveedores", "Proveedores"],
    ]) {
      await page.goto("/gestion/" + path);
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      await capture(path.split("?")[0]);
    }
  }
});

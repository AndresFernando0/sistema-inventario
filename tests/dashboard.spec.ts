import { expect, test } from "@playwright/test";
import { enterWorkspace } from "./fixtures";

test("dashboard conectado a Supabase en escritorio y movil", async ({
  page,
}) => {
  await enterWorkspace(page);
  await expect(
    page.getByRole("heading", { name: "Ingresos y costos" }),
  ).toBeVisible();
  await expect(page.getByTestId("income")).toHaveText(/^L /);
  await page.getByLabel("Periodo del dashboard").selectOption("week");
  await expect(page).toHaveURL(/periodo=week/);
  await page
    .getByRole("button", { name: /Ver orden OT-/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Detalle de la orden de trabajo",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const recent = page.getByRole("region", { name: "Ordenes recientes" });
  await recent
    .getByRole("button", { name: /, ver orden OT-/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Detalle de la orden de trabajo",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() =>
      recent.evaluate((element) => element.scrollWidth - element.clientWidth),
    )
    .toBe(0);
  await page.getByRole("button", { name: "Buscar en MotorFlow" }).click();
  await page
    .getByRole("combobox", { name: "Buscar en MotorFlow" })
    .fill("Corolla");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(
    page.getByRole("link", { name: /^Toyota Corolla/ }),
  ).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) < 760) {
    await page.getByRole("button", { name: "Abrir navegacion" }).click();
    await expect(page.getByRole("navigation")).toBeVisible();
    await page.getByRole("button", { name: "Cerrar navegacion" }).click();
  }
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(page.viewportSize()?.width);
});

test("la sesion y el tema persisten y el cierre protege la ruta", async ({
  page,
}) => {
  await enterWorkspace(page);
  await page.getByRole("button", { name: "Activar tema oscuro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Perfil de/ }).click();
  await page.getByRole("button", { name: "Cerrar sesion" }).click();
  await expect(page).toHaveURL(/\/ingresar/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/ingresar/);
});

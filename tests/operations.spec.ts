import { expect, test } from "@playwright/test";
import { enterWorkspace } from "./fixtures";

test("operaciones, documentos, inventario y exportacion", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "1440x900",
    "Recorrido funcional en una resolucion",
  );
  test.setTimeout(60_000);
  await enterWorkspace(page);
  await page.goto("/gestion/ordenes?vista=tablero");
  await expect(
    page.getByRole("region", { name: "Tablero de ordenes" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: /Toyota Corolla/ })
    .first()
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Historial de estados" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await expect(page).toHaveURL(/vista=tablero/);

  await page.goto("/gestion/agenda");
  await page.getByRole("link", { name: "Nueva cita" }).click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "Guardar cita" }),
  ).toBeVisible();
  await page.goto("/gestion/presupuestos");
  await page.getByRole("link", { name: "Ver cotizacion" }).first().click();
  await expect(
    page.getByRole("table", { name: "Conceptos del documento" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Imprimir o guardar PDF" }),
  ).toBeVisible();

  await page.goto("/gestion/inventario");
  await page.getByRole("link", { name: "Proveedores", exact: true }).click();
  await expect(page.getByRole("table", { name: "Proveedores" })).toBeVisible();
  await page.goto("/gestion/repuestos");
  await page
    .getByRole("link", { name: "Filtro de aceite", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Movimientos de inventario" }),
  ).toBeVisible();

  const csv = await page.request.get(
    "/gestion/reportes/exportar?periodo=month",
  );
  expect(csv.ok()).toBe(true);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain("Pagos recibidos (HNL)");
});

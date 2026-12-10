import { expect, test } from "@playwright/test";
import { enterWorkspace } from "./fixtures";

test("crea, edita y archiva un propietario con un vehiculo asociado", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "1440x900",
    "El caso de escritura solo necesita una resolucion",
  );
  test.setTimeout(60_000);
  await enterWorkspace(page);
  const tag = Date.now().toString(36).toUpperCase();
  const name = "Registro QA " + tag;
  const plate = "QA" + tag;
  await page.goto("/gestion/propietarios");
  await page.getByRole("link", { name: "Nuevo propietario" }).click();
  await page.getByLabel("Nombre completo").fill(name);
  await page.getByLabel("Telefono").fill("+504 9999-1234");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(name);
  await expect(page.locator(".feedback-toast")).toContainText(
    "Registro agregado.",
  );
  const ownerUrl = page.url();

  await page.goto("/gestion/vehiculos?nuevo=1");
  await page
    .getByRole("combobox", { name: "Propietario", exact: true })
    .selectOption({ label: name });
  await page.getByLabel("Placa", { exact: true }).fill(plate);
  await page.getByLabel("Marca", { exact: true }).fill("Subaru");
  await page.getByLabel("Modelo", { exact: true }).fill("QA " + tag);
  await page.getByLabel("Año", { exact: true }).fill("2021");
  await page
    .getByRole("combobox", { name: "Tipo de vehiculo", exact: true })
    .selectOption("Pickup");
  await page
    .getByRole("combobox", { name: "Transmision", exact: true })
    .selectOption("Manual");
  await page.getByLabel("Lectura del odometro", { exact: true }).fill("40000");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(plate);
  const vehicleUrl = page.url();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Tipo de vehiculo", exact: true }),
  ).toHaveValue("Pickup");
  await expect(
    page.getByRole("combobox", { name: "Transmision", exact: true }),
  ).toHaveValue("Manual");
  await page
    .getByRole("combobox", { name: "Transmision", exact: true })
    .selectOption("Automatica");
  await page
    .getByRole("combobox", { name: "Unidad del odometro", exact: true })
    .selectOption("Millas");
  await page.getByLabel("Lectura del odometro", { exact: true }).fill("25000");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("40,234 km");
  await expect(page.getByRole("dialog")).toContainText("Automatica");
  await expect(page.locator(".feedback-toast").last()).toHaveText(
    "Cambios guardados.",
  );

  await page.goto(ownerUrl);
  await expect(
    page.getByRole("link", { name: "Subaru QA " + tag }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Subaru QA " + tag }),
  ).toBeVisible();
  for (const path of [vehicleUrl, ownerUrl]) {
    await page.goto(path);
    await page.getByRole("link", { name: "Archivar", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar archivo" }).click();
    await expect(page.getByRole("dialog")).toContainText("Archivado");
    await expect(page.locator(".feedback-toast")).toContainText(
      "Registro archivado.",
    );
  }
});

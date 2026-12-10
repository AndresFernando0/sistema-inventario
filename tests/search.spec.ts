import { expect, test } from "@playwright/test";
import { enterWorkspace } from "./fixtures";

test("sugiere registros sin exigir tildes y permite abrirlos con el teclado", async ({
  page,
}) => {
  await enterWorkspace(page);
  await page.getByRole("button", { name: "Buscar en MotorFlow" }).click();
  const input = page.getByRole("combobox", { name: "Buscar en MotorFlow" });
  await input.fill("Maria Lopez");
  await expect(page.getByRole("option", { name: /María López/ })).toBeVisible();
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/gestion\/propietarios\?detalle=/);
  await expect(page.getByRole("dialog")).toContainText("María López");
});

test("exige sesion para consultar sugerencias", async ({ request }) => {
  const response = await request.get("/gestion/buscar/sugerencias?q=Corolla");
  expect(response.status()).toBe(401);
});

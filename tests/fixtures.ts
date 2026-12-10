import { expect, test, type Page } from "@playwright/test";

export async function enterWorkspace(page: Page) {
  const email = process.env.MOTORFLOW_E2E_EMAIL;
  const password = process.env.MOTORFLOW_E2E_PASSWORD;
  test.skip(
    !email || !password,
    "Requiere la cuenta de prueba en .env.playwright.local",
  );
  await page.goto("/ingresar");
  await page.getByLabel("Correo electronico").fill(email!);
  await page.getByLabel("Contraseña", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Entrar a MotorFlow" }).click();
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible({ timeout: 15_000 });
}

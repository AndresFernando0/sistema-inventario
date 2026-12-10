import { expect, test } from "@playwright/test";

test("muestra avisos personalizados al validar los campos", async ({
  page,
}) => {
  await page.goto("/ingresar");
  const email = page.getByRole("textbox", {
    name: "Correo electronico",
    exact: true,
  });
  const submit = page.getByRole("button", { name: "Entrar a MotorFlow" });
  await submit.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription("Completa este campo.");
  await expect(page.locator(".feedback-field-hint")).toHaveCount(2);
  await email.fill("sin-arroba");
  await expect(email).toHaveAccessibleDescription(
    "Escribe un correo valido, como nombre@ejemplo.com.",
  );
  await email.fill("qa@example.com");
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator(".feedback-field-hint")).toHaveCount(1);
  await expect(page).toHaveURL(/\/ingresar/);
});

test("redirects protected pages to login and offers recovery", async ({
  page,
}) => {
  await page.goto("/gestion/propietarios");
  await expect(page).toHaveURL(/\/ingresar/);
  await expect(
    page.getByRole("heading", { name: "Iniciar sesion" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Recuperar contraseña" }).click();
  await expect(
    page.getByRole("heading", { name: "Recuperar contraseña" }),
  ).toBeVisible();
});

import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { enterWorkspace } from "./fixtures";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

test("persiste los cambios de servicio y muestra avisos en cada resultado", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "1440x900",
    "Una resolucion para las escrituras QA",
  );
  test.setTimeout(90_000);
  await enterWorkspace(page);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  expect(url).toBe("https://bpdyegwtnzcuufotbylv.supabase.co");
  const db = createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const login = await db.auth.signInWithPassword({
    email: process.env.MOTORFLOW_E2E_EMAIL!,
    password: process.env.MOTORFLOW_E2E_PASSWORD!,
  });
  expect(login.error).toBeNull();

  const name = "Servicio QA Revision " + Date.now();
  const edited = name + " Editado";
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (
      response.status() >= 500 &&
      new URL(response.url()).origin === new URL(page.url()).origin
    )
      errors.push(
        "HTTP " + response.status() + " " + new URL(response.url()).pathname,
      );
  });

  try {
    const createUrl = "/gestion/servicios?nuevo=1";
    const save = page.getByRole("button", { name: "Guardar", exact: true });
    const toast = page.locator(".feedback-toast").last();
    async function fillService(label: string) {
      await page
        .getByRole("textbox", { name: "Nombre del servicio", exact: true })
        .fill(label);
      await page
        .getByRole("textbox", { name: "Categoria", exact: true })
        .fill("QA");
      await page
        .getByRole("spinbutton", { name: "Precio base (L)", exact: true })
        .fill("235.50");
      await page
        .getByRole("spinbutton", { name: "Duracion (minutos)", exact: true })
        .fill("35");
    }

    await page.goto(createUrl);
    await save.click();
    await expect(page.locator(".feedback-field-hint").first()).toHaveText(
      "Completa este campo.",
    );
    await fillService(name);
    await save.click();
    await expect(toast).toHaveText("Registro agregado.");
    const saved = await db
      .from("services")
      .select("id,base_price,active")
      .eq("name", name)
      .single();
    expect(saved.error).toBeNull();
    expect(saved.data).toMatchObject({ base_price: 235.5, active: true });
    const id = saved.data!.id;

    await page.goto(createUrl);
    await fillService(name);
    await save.click();
    await expect(toast).toContainText("Ya existe un registro");
    await expect(toast).toHaveAttribute("data-tone", "error");

    const details = "/gestion/servicios?detalle=" + id;
    await page.goto(details);
    await page.getByRole("link", { name: "Editar", exact: true }).click();
    await fillService(edited);
    await save.click();
    await expect(toast).toHaveText("Cambios guardados.");
    await page.reload();
    await expect(page.getByRole("dialog")).toContainText(edited);
    await page.goto("/gestion/agenda?nuevo=1");
    const option = page
      .getByRole("combobox", { name: "Servicio", exact: true })
      .locator("option")
      .filter({ hasText: edited });
    await expect(option).toHaveCount(1);

    await page.goto(details);
    await page.getByRole("link", { name: "Archivar", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar archivo" }).click();
    await expect(toast).toHaveText("Registro archivado.");
    const archived = await db
      .from("services")
      .select("name,active")
      .eq("id", id)
      .single();
    expect(archived.error).toBeNull();
    expect(archived.data).toEqual({ name: edited, active: false });
    await page.goto("/gestion/agenda?nuevo=1");
    await expect(option).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    const cleanup = await db
      .from("services")
      .update({ active: false })
      .in("name", [name, edited])
      .eq("active", true);
    await db.auth.signOut();
    expect(cleanup.error).toBeNull();
  }
});

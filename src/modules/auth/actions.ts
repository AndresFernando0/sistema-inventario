"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { appOrigin } from "@/lib/supabase/config";
import { serverClient } from "@/lib/supabase/server";

const emailSchema = z.email().max(254);
export type AuthResult = { error?: string; message?: string };

export async function signIn(
  _state: AuthResult,
  form: FormData,
): Promise<AuthResult> {
  const email = emailSchema.safeParse(form.get("email"));
  const password = form.get("password");
  if (
    !email.success ||
    typeof password !== "string" ||
    !password ||
    password.length > 128
  ) {
    return { error: "Ingresa un correo y una contraseña validos." };
  }

  const db = await serverClient();
  if (!db)
    return { error: "Configura el proyecto Supabase para iniciar sesion." };
  const { data, error } = await db.auth.signInWithPassword({
    email: email.data,
    password,
  });
  if (error || !data.user)
    return {
      error:
        "No se pudo iniciar sesion. Comprueba tus credenciales y la conexion con Supabase.",
    };
  const { data: profile } = await db
    .from("profiles")
    .select("active")
    .eq("id", data.user.id)
    .eq("active", true)
    .maybeSingle();
  if (!profile) {
    await db.auth.signOut();
    return { error: "Esta cuenta no tiene acceso activo a MotorFlow." };
  }
  redirect("/");
}

export async function signOut() {
  const db = await serverClient();
  await db?.auth.signOut({ scope: "local" });
  (await cookies()).delete("motorflow-recovery");
  redirect("/ingresar");
}

export async function requestRecovery(
  _state: AuthResult,
  form: FormData,
): Promise<AuthResult> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: "Ingresa un correo valido." };
  const db = await serverClient();
  if (!db)
    return {
      error: "Configura el proyecto Supabase para recuperar la contraseña.",
    };
  await db.auth.resetPasswordForEmail(email.data, {
    redirectTo: new URL("/auth/confirm", appOrigin).href,
  });
  return {
    message:
      "Si el correo esta asociado a una cuenta, recibiras un enlace de recuperacion.",
  };
}

export async function resetPassword(
  _state: AuthResult,
  form: FormData,
): Promise<AuthResult> {
  const password = z.string().min(12).max(128).safeParse(form.get("password"));
  if (!password.success)
    return { error: "Usa una contraseña de 12 a 128 caracteres." };
  if (password.data !== form.get("confirmation"))
    return { error: "Las contraseñas deben coincidir." };
  const db = await serverClient();
  const store = await cookies();
  const recoveryId = store.get("motorflow-recovery")?.value;
  const { data } = db && recoveryId ? await db.auth.getUser() : { data: null };
  if (!db || !recoveryId || data?.user?.id !== recoveryId)
    return { error: "El enlace de recuperacion ha caducado." };
  const { error } = await db.auth.updateUser({ password: password.data });
  if (error)
    return {
      error:
        "No se pudo actualizar la contraseña. Solicita un enlace nuevo si el problema continua.",
    };
  store.delete("motorflow-recovery");
  await db.auth.signOut({ scope: "global" });
  redirect("/ingresar?clave=actualizada");
}

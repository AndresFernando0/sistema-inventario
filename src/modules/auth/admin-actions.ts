"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { administrationClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

const profileData = z.object({
  name: z.string().trim().min(2).max(120),
  role: z.enum(["admin", "reception", "mechanic"]),
});
const accountData = profileData.extend({
  email: z.email().max(254),
  password: z.string().min(12).max(128),
  mechanicId: z.union([z.uuid(), z.literal("")]),
});

export async function createStaff(
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin") return { error: "Accion no autorizada." };
  const result = accountData.safeParse(Object.fromEntries(form));
  if (!result.success)
    return {
      error:
        "Completa el nombre, correo, rol y una contraseña de al menos 12 caracteres.",
    };
  const { email, name, password, role, mechanicId } = result.data;
  if (mechanicId && role !== "mechanic")
    return { error: "Selecciona el rol Mecanico para asociar una ficha." };
  const admin = administrationClient();
  if (!admin)
    return {
      error:
        "La administracion de usuarios necesita la clave de servidor del proyecto.",
    };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user)
    return {
      error:
        "No se pudo crear la cuenta. Comprueba que el correo no este registrado.",
    };
  const id = data.user.id;
  const { error: profileError } = await admin
    .from("profiles")
    .insert({ id, full_name: name, role });
  if (profileError) {
    await admin.auth.admin.deleteUser(id);
    return { error: "No se pudo crear el perfil de acceso." };
  }
  if (mechanicId) {
    const updated = await db
      .from("mechanics")
      .update({ profile_id: id })
      .eq("id", mechanicId)
      .is("profile_id", null)
      .eq("active", true)
      .select("id")
      .single();
    if (updated.error) {
      await admin.auth.admin.deleteUser(id);
      return {
        error: "La ficha de mecanico ya esta asignada o no esta activa.",
      };
    }
  }
  revalidatePath("/gestion/usuarios");
  return { success: true };
}

export async function updateStaff(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (
    profile.role !== "admin" ||
    id === profile.id ||
    !z.uuid().safeParse(id).success
  )
    return { error: "Accion no autorizada." };
  const result = profileData
    .extend({ active: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(form));
  if (!result.success)
    return { error: "Revisa el nombre y el rol de la cuenta." };
  const { name, role, active } = result.data;
  const { error } = await db
    .from("profiles")
    .update({ full_name: name, role, active: active === "true" })
    .eq("id", id)
    .select("id")
    .single();
  if (error) return { error: "No se pudo actualizar la cuenta." };
  revalidatePath("/gestion/usuarios");
  return { success: true };
}

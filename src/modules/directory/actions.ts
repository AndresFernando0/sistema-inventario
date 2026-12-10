"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import { canEdit, catalogs, type CatalogName } from "./catalog";
import { validations } from "./validation";

export type Mutation = {
  error?: string;
  success?: boolean;
  id?: string;
  message?: string;
};
const uuid = z.uuid();

function message(error: { code?: string; message: string } | null | undefined) {
  if (error?.code === "23505")
    return "Ya existe un registro con uno de los identificadores ingresados.";
  if (error?.code === "23514" && error.message.includes("kilometraje"))
    return "La lectura del odometro no puede ser menor a la registrada.";
  if (error?.code === "23503")
    return "El registro relacionado no esta disponible.";
  return "No se pudo guardar el registro. Comprueba el acceso y los datos.";
}

export async function saveRecord(
  catalog: CatalogName,
  id: string | null,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (
    !canEdit(profile.role, catalog) ||
    !Object.hasOwn(catalogs, catalog) ||
    (id !== null && !uuid.safeParse(id).success)
  )
    return { error: "Accion no autorizada." };
  const fields = Object.fromEntries(
    catalogs[catalog].fields.map(({ name }) => [
      name,
      typeof form.get(name) === "string" ? String(form.get(name)).trim() : "",
    ]),
  );
  const result = validations[catalog].safeParse(fields);
  if (!result.success) {
    const key = result.error.issues[0]?.path[0];
    const label = catalogs[catalog].fields.find(
      (field) => field.name === key,
    )?.label;
    return {
      error: label
        ? "Revisa el campo " + label + "."
        : "Revisa los datos ingresados.",
    };
  }

  if (catalog === "vehiculos" && "customer_id" in result.data) {
    const owner = await db
      .from("customers")
      .select("active")
      .eq("id", result.data.customer_id)
      .maybeSingle();
    if (!owner.data?.active) {
      const previous = id
        ? await db
            .from("vehicles")
            .select("customer_id")
            .eq("id", id)
            .maybeSingle()
        : null;
      if (previous?.data?.customer_id !== result.data.customer_id)
        return { error: "Selecciona un propietario activo." };
    }
  }

  const payload = result.data;
  const save =
    "sku" in payload
      ? id
        ? db.from("parts").update(payload).eq("id", id)
        : db.from("parts").insert(payload)
      : "tax_id" in payload
        ? id
          ? db.from("suppliers").update(payload).eq("id", id)
          : db.from("suppliers").insert(payload)
        : "customer_id" in payload
          ? id
            ? db.from("vehicles").update(payload).eq("id", id)
            : db.from("vehicles").insert(payload)
          : "specialty" in payload
            ? id
              ? db.from("mechanics").update(payload).eq("id", id)
              : db.from("mechanics").insert(payload)
            : "base_price" in payload
              ? id
                ? db.from("services").update(payload).eq("id", id)
                : db.from("services").insert(payload)
              : id
                ? db.from("customers").update(payload).eq("id", id)
                : db.from("customers").insert(payload);
  const { data, error } = await save.select("id").single();
  if (error || !data) return { error: message(error) };
  revalidatePath("/gestion/" + catalog);
  if (catalog === "servicios") revalidatePath("/gestion/agenda");
  return { success: true, id: data.id };
}

export async function toggleRecord(
  catalog: CatalogName,
  id: string,
  active: boolean,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (
    !Object.hasOwn(catalogs, catalog) ||
    !canEdit(profile.role, catalog) ||
    !uuid.safeParse(id).success ||
    typeof active !== "boolean"
  ) {
    return { error: "Accion no autorizada." };
  }
  const { data, error } = await db
    .from(catalogs[catalog].table)
    .update({ active })
    .eq("id", id)
    .select("id")
    .single();
  if (error || !data) return { error: message(error) };
  revalidatePath("/gestion/" + catalog);
  if (catalog === "servicios") revalidatePath("/gestion/agenda");
  return {
    success: true,
    id: data.id,
    message: active ? "Registro activado." : "Registro archivado.",
  };
}

const allowedImages = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export async function uploadVehiclePhoto(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (!canEdit(profile.role, "vehiculos") || !uuid.safeParse(id).success)
    return { error: "Accion no autorizada." };
  const file = form.get("photo");
  const extension =
    file instanceof File ? allowedImages.get(file.type) : undefined;
  if (
    !(file instanceof File) ||
    !extension ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  )
    return { error: "Selecciona una imagen JPG, PNG o WebP de hasta 5 MB." };

  const path = id + "/" + crypto.randomUUID() + "." + extension;
  const bucket = db.storage.from("vehicle-photos");
  const uploaded = await bucket.upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (uploaded.error) return { error: "No se pudo subir la fotografia." };
  const { error } = await db
    .from("vehicle_photos")
    .insert({ vehicle_id: id, object_path: path });
  if (error) {
    await bucket.remove([path]);
    return { error: "No se pudo asociar la fotografia al vehiculo." };
  }
  revalidatePath("/gestion/vehiculos");
  return { success: true };
}

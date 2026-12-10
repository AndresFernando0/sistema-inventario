"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

const settings = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().max(250),
  phone: z.string().trim().max(35),
  email: z.union([z.email().max(254), z.literal("")]),
  tax: z
    .string()
    .regex(/^\d{1,3}(\.\d{1,2})?$/)
    .transform(Number)
    .pipe(z.number().min(0).max(100)),
});

export async function updateWorkshop(
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin") return { error: "Accion no autorizada." };
  const parsed = settings.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "Revisa los datos y define un impuesto entre 0 y 100." };
  const { name, address, phone, email, tax } = parsed.data;
  const { error } = await db
    .from("workshop_settings")
    .update({
      name,
      address: address || null,
      phone: phone || null,
      email: email || null,
      tax_rate: tax,
    })
    .eq("id", true)
    .select("id")
    .single();
  if (error)
    return { error: "No se pudo guardar la configuracion del taller." };
  revalidatePath("/", "layout");
  return { success: true };
}

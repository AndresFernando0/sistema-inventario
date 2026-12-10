"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

export async function addPart(
  order: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin" || !z.uuid().safeParse(order).success)
    return { error: "Accion no autorizada." };
  const input = z
    .object({
      part: z.uuid(),
      quantity: z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.number().int().min(1).max(100)),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success)
    return { error: "Selecciona un repuesto e indica una cantidad valida." };
  const result = await db.rpc("add_order_part", {
    target_order: order,
    target_part: input.data.part,
    units: input.data.quantity,
  });
  if (result.error)
    return {
      error:
        "La orden no admite nuevos repuestos o tiene una cotizacion pendiente o aprobada.",
    };
  revalidatePath("/gestion/ordenes");
  return { success: true };
}

export async function confirmConsumption(line: string): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin" || !z.uuid().safeParse(line).success)
    return { error: "Accion no autorizada." };
  const result = await db.rpc("consume_order_part", { target_line: line });
  if (result.error)
    return {
      error:
        "No se pudo confirmar el consumo. Comprueba las existencias y el estado de la orden.",
    };
  revalidatePath("/gestion/ordenes");
  revalidatePath("/gestion/inventario");
  revalidatePath("/gestion/repuestos");
  revalidatePath("/");
  return { success: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

const idSchema = z.uuid();

export async function addOrderService(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic" || !idSchema.safeParse(id).success)
    return { error: "Accion no autorizada." };
  const input = z
    .object({
      service: idSchema,
      units: z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.number().int().min(1).max(100)),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success)
    return { error: "Selecciona un servicio y una cantidad valida." };
  const result = await db.rpc("add_order_service", {
    target_order: id,
    target_service: input.data.service,
    units: input.data.units,
  });
  if (result.error)
    return {
      error:
        "No se pudo agregar el servicio. Comprueba el estado de la orden y la cotizacion.",
    };
  revalidatePath("/gestion/ordenes");
  return { success: true };
}

export async function issueEstimate(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic" || !idSchema.safeParse(id).success)
    return { error: "Accion no autorizada." };
  const days = z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(365))
    .safeParse(form.get("days"));
  if (!days.success)
    return { error: "Define un plazo valido entre 1 y 365 dias." };
  const result = await db.rpc("issue_estimate", {
    target_order: id,
    valid_days: days.data,
  });
  if (result.error || !result.data)
    return {
      error:
        "No se pudo generar la cotizacion. La orden debe estar en diagnostico o por aprobar y tener conceptos registrados.",
    };
  revalidatePath("/gestion/ordenes");
  revalidatePath("/gestion/presupuestos");
  return { id: result.data, success: true };
}

export async function decideEstimate(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  const decision = z
    .enum(["approved", "rejected", "expired"])
    .safeParse(form.get("decision"));
  if (
    profile.role === "mechanic" ||
    !idSchema.safeParse(id).success ||
    !decision.success
  )
    return { error: "Accion no autorizada." };
  const result = await db.rpc("decide_estimate", {
    target_estimate: id,
    decision: decision.data,
  });
  if (result.error)
    return {
      error:
        "No se pudo aplicar la decision. Comprueba el estado de la orden y la vigencia de la cotizacion.",
    };
  revalidatePath("/gestion/presupuestos");
  revalidatePath("/gestion/documentos/presupuesto/" + id);
  revalidatePath("/gestion/ordenes");
  revalidatePath("/");
  return { success: true };
}

export async function issueInvoice(id: string): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic" || !idSchema.safeParse(id).success)
    return { error: "Accion no autorizada." };
  const result = await db.rpc("issue_invoice", { target_order: id });
  if (result.error || !result.data)
    return {
      error:
        "La orden debe estar lista para entrega o entregada y tener una cotizacion aprobada.",
    };
  revalidatePath("/gestion/facturacion");
  revalidatePath("/");
  return { id: result.data, success: true };
}

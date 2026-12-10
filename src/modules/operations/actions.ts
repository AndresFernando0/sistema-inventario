"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

const payment = z.object({
  request: z.uuid(),
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,10}(\.\d{1,2})?$/)
    .transform(Number)
    .pipe(z.number().positive()),
  method: z.enum(["cash", "card", "transfer", "other"]),
});

export async function registerPayment(
  invoiceId: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic" || !z.uuid().safeParse(invoiceId).success)
    return { error: "Accion no autorizada." };
  const parse = payment.safeParse(Object.fromEntries(form));
  if (!parse.success)
    return {
      error: "Ingresa un importe valido y selecciona el metodo de pago.",
    };
  const result = await db.rpc("record_payment", {
    request_id: parse.data.request,
    target_invoice: invoiceId,
    paid_amount: parse.data.amount,
    paid_method: parse.data.method,
  });
  if (result.error)
    return {
      error:
        result.error.code === "23514"
          ? "Comprueba el saldo del comprobante y el importe."
          : "No se pudo registrar el pago.",
    };
  revalidatePath("/gestion/facturacion");
  revalidatePath("/");
  return { success: true };
}

const movement = z.object({
  request: z.uuid(),
  kind: z.enum(["entry", "exit", "adjustment"]),
  quantity: z
    .string()
    .regex(/^-?\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(-1000000).max(1000000)),
  notes: z.string().trim().max(2000),
});

export async function registerMovement(
  partId: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin" || !z.uuid().safeParse(partId).success)
    return { error: "Accion no autorizada." };
  const parse = movement.safeParse(Object.fromEntries(form));
  if (
    !parse.success ||
    parse.data.quantity === 0 ||
    (parse.data.kind !== "adjustment" && parse.data.quantity < 0)
  ) {
    return {
      error:
        "Indica una cantidad entera distinta de cero. Usa un valor negativo solo para reducir existencias en un ajuste.",
    };
  }
  const { request, kind, quantity, notes } = parse.data;
  const result = await db.rpc("move_inventory", {
    request_id: request,
    target_part: partId,
    movement_kind: kind,
    delta: kind === "exit" ? -quantity : quantity,
    memo: notes,
  });
  if (result.error)
    return {
      error:
        result.error.code === "23514"
          ? "La operacion no es valida o dejaria existencias negativas."
          : "No se pudo registrar el movimiento.",
    };
  revalidatePath("/gestion/inventario");
  revalidatePath("/");
  return { success: true };
}

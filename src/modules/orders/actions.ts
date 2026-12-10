"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import { statuses, type Status } from "@/modules/dashboard/data";
import type { Mutation } from "@/modules/directory/actions";

const opening = z.object({
  requestId: z.uuid(),
  vehicle: z.uuid(),
  mechanic: z.union([z.uuid(), z.literal("")]),
  reason: z.string().trim().min(2).max(2000),
  priority: z.enum(["normal", "low", "high", "urgent"]),
});
const orderStatus = z.custom<Status>(
  (value) => typeof value === "string" && Object.hasOwn(statuses, value),
);
const update = z.object({
  expected: orderStatus,
  status: orderStatus,
  diagnosis: z.string().trim().max(4000),
  progress: z
    .string()
    .regex(/^\d{1,3}$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(100)),
  notes: z.string().trim().max(2000),
});

export async function openOrder(
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic")
    return { error: "Tu rol no puede abrir ordenes." };
  const parsed = opening.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: "Selecciona un vehiculo e indica el motivo de ingreso." };
  const { requestId, vehicle, mechanic, reason, priority } = parsed.data;
  const { data, error } = await db.rpc("open_work_order", {
    request_id: requestId,
    target_vehicle: vehicle,
    intake_reason: reason,
    intake_priority: priority,
    ...(mechanic ? { assignee: mechanic } : {}),
  });
  if (error || !data)
    return {
      error:
        "No se pudo abrir la orden. Comprueba que el propietario, el vehiculo y el mecanico esten activos.",
    };
  revalidatePath("/");
  revalidatePath("/gestion/ordenes");
  return { id: data, success: true };
}

export async function saveOrder(
  id: string,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db } = await requireStaff();
  const parsed = update.safeParse(Object.fromEntries(form));
  if (!parsed.success || !z.uuid().safeParse(id).success)
    return { error: "Revisa los datos de la orden." };
  const { expected, status, diagnosis, progress, notes } = parsed.data;
  const { data, error } = await db.rpc("update_work_order", {
    target_order: id,
    expected_status: expected,
    next_status: status,
    diagnosis_text: diagnosis,
    progress_value: progress,
    change_note: notes,
  });
  if (error || !data)
    return {
      error:
        error?.code === "40001"
          ? "El estado cambio. Cierra la orden y vuelve a abrirla."
          : "No se pudo aplicar el cambio. Revisa la transicion y tus permisos.",
    };
  revalidatePath("/");
  revalidatePath("/gestion/ordenes");
  return { id: data, success: true };
}

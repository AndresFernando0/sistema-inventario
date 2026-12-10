"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import type { Mutation } from "@/modules/directory/actions";

const appointment = z.object({
  vehicle: z.uuid(),
  service: z.uuid(),
  mechanic: z.union([z.uuid(), z.literal("")]),
  starts: z.iso.datetime({ local: true, precision: -1 }),
  duration: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(14400)),
  notes: z.string().trim().max(2000),
  status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]),
});

export async function saveAppointment(
  id: string | null,
  _state: Mutation,
  form: FormData,
): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (
    profile.role === "mechanic" ||
    (id !== null && !z.uuid().safeParse(id).success)
  )
    return { error: "Accion no autorizada." };
  const parsed = appointment.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return {
      error: "Revisa el vehiculo, el servicio, la fecha y la duracion.",
    };
  const { vehicle, service, mechanic, starts, duration, notes, status } =
    parsed.data;
  const instant = new Date(starts + ":00-06:00");
  if (!Number.isFinite(instant.getTime()))
    return { error: "La fecha de la cita no es valida." };
  const payload = {
    vehicle_id: vehicle,
    service_id: service,
    mechanic_id: mechanic || null,
    starts_at: instant.toISOString(),
    duration_minutes: duration,
    notes: notes || null,
    status,
  };
  const table = db.from("appointments");
  const result = await (
    id ? table.update(payload).eq("id", id) : table.insert(payload)
  )
    .select("id")
    .single();
  if (result.error || !result.data)
    return {
      error:
        result.error?.code === "23514"
          ? result.error.message
          : "No se pudo guardar la cita. Comprueba su estado y disponibilidad.",
    };
  revalidatePath("/gestion/agenda");
  revalidatePath("/");
  return { id: result.data.id, success: true };
}

export async function convertAppointment(id: string): Promise<Mutation> {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic" || !z.uuid().safeParse(id).success)
    return { error: "Accion no autorizada." };
  const result = await db.rpc("convert_appointment", { appointment_id: id });
  if (result.error || !result.data)
    return {
      error:
        "No se pudo convertir la cita. Comprueba que el vehiculo, el propietario y el servicio sigan activos.",
    };
  revalidatePath("/");
  revalidatePath("/gestion/agenda");
  revalidatePath("/gestion/ordenes");
  return { id: result.data, success: true };
}

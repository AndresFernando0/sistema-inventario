"use client";

import { useActionFeedback } from "@/components/feedback";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Drawer } from "@/components/admin-shell";
import { timeZone } from "@/modules/dashboard/data";
import { saveAppointment, convertAppointment } from "./agenda-actions";
import type { Database } from "@/lib/supabase/database.types";

type Entry = Database["public"]["Tables"]["appointments"]["Row"];
type Option = { id: string; label: string };
const close = "/gestion/agenda";

function Options({ entries }: { entries: Option[] }) {
  return entries.map(({ id, label }) => (
    <option value={id} key={id}>
      {label}
    </option>
  ));
}

function Convert({ id }: { id: string }) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(
    convertAppointment.bind(null, id),
    {},
  );
  useActionFeedback(state, "Cita convertida en orden.");
  useEffect(() => {
    if (state.success && state.id)
      router.replace("/gestion/ordenes?detalle=" + state.id);
  }, [state, router]);
  return (
    <form className="order-form record-section" action={submit}>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="filter-button" disabled={pending}>
        {pending ? "Convirtiendo…" : "Convertir en orden"}
      </button>
    </form>
  );
}

export function AppointmentDrawer({
  entry,
  vehicles,
  services,
  mechanics,
}: {
  entry?: Entry;
  vehicles: Option[];
  services: Option[];
  mechanics: Option[];
}) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(
    saveAppointment.bind(null, entry?.id ?? null),
    {},
  );
  useActionFeedback(state, entry ? "Cita actualizada." : "Cita agendada.");
  useEffect(() => {
    if (state.success) router.replace(close);
  }, [state, router]);
  const date = entry
    ? new Intl.DateTimeFormat("sv-SE", {
        timeZone,
        dateStyle: "short",
        timeStyle: "short",
        hourCycle: "h23",
      })
        .format(new Date(entry.starts_at))
        .replace(" ", "T")
    : undefined;
  return (
    <Drawer
      title={entry ? "Editar cita" : "Nueva cita"}
      description="Selecciona el vehiculo y la hora del servicio."
      onClose={() => router.replace(close)}
    >
      <form className="order-form" action={submit}>
        <label>
          Vehiculo
          <select
            name="vehicle"
            defaultValue={entry?.vehicle_id ?? ""}
            required
          >
            <option value="">Selecciona un vehiculo</option>
            <Options entries={vehicles} />
          </select>
        </label>
        <label>
          Servicio
          <select
            name="service"
            defaultValue={entry?.service_id ?? ""}
            required
          >
            <option value="">Selecciona un servicio</option>
            <Options entries={services} />
          </select>
        </label>
        <label>
          Mecanico
          <select name="mechanic" defaultValue={entry?.mechanic_id ?? ""}>
            <option value="">Por asignar</option>
            <Options entries={mechanics} />
          </select>
        </label>
        <label>
          Fecha y hora de Tegucigalpa
          <input
            type="datetime-local"
            name="starts"
            defaultValue={date}
            required
          />
        </label>
        <label>
          Duracion (minutos)
          <input
            type="number"
            name="duration"
            min="1"
            max="14400"
            defaultValue={entry?.duration_minutes ?? 60}
            required
          />
        </label>
        <label>
          Estado
          <select name="status" defaultValue={entry?.status ?? "scheduled"}>
            <option value="scheduled">Programada</option>
            <option value="confirmed">Confirmada</option>
            {entry && (
              <>
                <option value="completed">Completada</option>
                <option value="cancelled">Cancelada</option>
              </>
            )}
          </select>
        </label>
        <label>
          Observaciones
          <textarea
            name="notes"
            rows={3}
            maxLength={2000}
            defaultValue={entry?.notes ?? ""}
          />
        </label>
        {state.error && <p role="alert">{state.error}</p>}
        <button className="primary-button" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cita"}
        </button>
      </form>
      {entry && <Convert id={entry.id} />}
    </Drawer>
  );
}

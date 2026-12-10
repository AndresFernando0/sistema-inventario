import Link from "next/link";
import { Plus } from "lucide-react";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import {
  formatAppointment,
  resultLink,
  WorkspaceTable,
} from "@/modules/dashboard/sections";
import { AppointmentDrawer } from "@/modules/operations/agenda-drawer";

const labels: Record<string, string> = {
  scheduled: "Programada",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
  converted: "Convertida en orden",
};
const editable = (status: string) =>
  ["scheduled", "confirmed"].includes(status);

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ nuevo?: string; cita?: string }>;
}) {
  const { db, profile } = await requireStaff();
  const { nuevo, cita } = await searchParams;
  const office = profile.role !== "mechanic";
  const editing = office && z.uuid().safeParse(cita).success ? cita : undefined;
  const showForm = office && (nuevo === "1" || Boolean(editing));
  const [result, record, vehicles, services, mechanics] = await Promise.all([
    db
      .from("appointments")
      .select(
        "id,starts_at,duration_minutes,status,order_id,vehicles(make,model,plate),services(name),mechanics(full_name)",
      )
      .order("starts_at")
      .limit(100),
    editing
      ? db.from("appointments").select("*").eq("id", editing).maybeSingle()
      : Promise.resolve({ data: null }),
    showForm
      ? db
          .from("vehicles")
          .select("id,make,model,plate,customers!inner(active)")
          .eq("active", true)
          .eq("customers.active", true)
          .order("make")
          .limit(500)
      : Promise.resolve({ data: [] }),
    showForm
      ? db
          .from("services")
          .select("id,name")
          .eq("active", true)
          .order("name")
          .limit(500)
      : Promise.resolve({ data: [] }),
    showForm
      ? db
          .from("mechanics")
          .select("id,full_name")
          .eq("active", true)
          .order("full_name")
          .limit(500)
      : Promise.resolve({ data: [] }),
  ]);
  if (result.error) throw new Error("No se pudo cargar la agenda");
  return (
    <>
      <WorkspaceTable
        title="Agenda"
        caption="Citas registradas y disponibilidad del taller."
        headings={[
          "Fecha",
          "Vehiculo",
          "Servicio",
          "Mecanico",
          "Duracion",
          "Estado",
          "Acciones",
        ]}
        actions={
          office ? (
            <Link className="primary-button" href="/gestion/agenda?nuevo=1">
              <Plus size={17} />
              Nueva cita
            </Link>
          ) : undefined
        }
        rows={result.data.map((entry) => ({
          id: entry.id,
          cells: [
            formatAppointment(entry.starts_at),
            entry.vehicles
              ? entry.vehicles.make +
                " " +
                entry.vehicles.model +
                " · " +
                entry.vehicles.plate
              : "—",
            entry.services?.name ?? "—",
            entry.mechanics?.full_name ?? "Por asignar",
            entry.duration_minutes + " min",
            <span key="status" className="status-tag diagnosis">
              {labels[entry.status] ?? entry.status}
            </span>,
            entry.order_id
              ? resultLink(
                  "/gestion/ordenes?detalle=" + entry.order_id,
                  "Ver orden",
                )
              : office && editable(entry.status)
                ? resultLink("/gestion/agenda?cita=" + entry.id, "Editar cita")
                : "—",
          ],
        }))}
      />
      {showForm &&
        (!editing || (record.data && editable(record.data.status))) && (
          <AppointmentDrawer
            entry={record.data ?? undefined}
            vehicles={(vehicles.data ?? []).map((v) => ({
              id: v.id,
              label: v.make + " " + v.model + " · " + v.plate,
            }))}
            services={(services.data ?? []).map((s) => ({
              id: s.id,
              label: s.name,
            }))}
            mechanics={(mechanics.data ?? []).map((m) => ({
              id: m.id,
              label: m.full_name,
            }))}
          />
        )}
    </>
  );
}

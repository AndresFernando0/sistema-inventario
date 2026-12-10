import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/supabase/session";
import {
  WorkspaceTable,
  formatAppointment,
  moneyCell,
  resultLink,
} from "@/modules/dashboard/sections";

const estimateLabels = {
  draft: "Borrador",
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  expired: "Vencida",
};

export default async function Estimates() {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic") notFound();
  const result = await db
    .from("estimates")
    .select(
      "id,estimate_number,issued_at,status,work_orders(order_number,vehicles(make,model,plate)),estimate_items(total)",
    )
    .order("issued_at", { ascending: false })
    .limit(100);
  if (result.error)
    throw new Error("No se pudo consultar el listado de cotizaciones");
  return (
    <WorkspaceTable
      title="Cotizaciones"
      caption="Consulta las cotizaciones emitidas y registra su decision."
      headings={[
        "Cotizacion",
        "Emision",
        "Orden",
        "Vehiculo",
        "Total",
        "Estado",
        "Acciones",
      ]}
      rows={result.data.map((entry) => ({
        id: entry.id,
        cells: [
          "PRE-" + entry.estimate_number,
          formatAppointment(entry.issued_at),
          entry.work_orders ? "OT-" + entry.work_orders.order_number : "—",
          entry.work_orders?.vehicles
            ? entry.work_orders.vehicles.make +
              " " +
              entry.work_orders.vehicles.model
            : "—",
          moneyCell(
            entry.estimate_items.reduce(
              (total, item) => total + (item.total ?? 0),
              0,
            ),
          ),
          <span
            className={
              "status-tag " +
              (entry.status === "approved" ? "ready" : "approval")
            }
            key="status"
          >
            {estimateLabels[entry.status]}
          </span>,
          resultLink(
            "/gestion/documentos/presupuesto/" + entry.id,
            "Ver cotizacion",
          ),
        ],
      }))}
    />
  );
}

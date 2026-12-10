import { z } from "zod";
import { TransactionDrawer } from "@/modules/operations/transaction-drawer";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/supabase/session";
import {
  WorkspaceTable,
  formatAppointment,
  moneyCell,
  resultLink,
} from "@/modules/dashboard/sections";

const states = {
  pending: "Pendiente",
  partial: "Pago parcial",
  paid: "Pagado",
  void: "Anulado",
};

export default async function Billing({
  searchParams,
}: {
  searchParams: Promise<{ pago?: string }>;
}) {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic") notFound();
  const { pago } = await searchParams;
  const result = await db
    .from("invoices")
    .select(
      "id,invoice_number,issued_at,status,total,payments(amount),work_orders(order_number,vehicles(customers(full_name)))",
    )
    .order("issued_at", { ascending: false })
    .limit(100);
  if (result.error) throw new Error("No se pudo consultar la facturacion");
  const open = (value: "pending" | "partial" | "paid" | "void") =>
    value === "pending" || value === "partial";
  const selected = z.uuid().safeParse(pago).success
    ? result.data.find((entry) => entry.id === pago && open(entry.status))
    : undefined;
  const balance = (entry: (typeof result.data)[number]) =>
    Math.round(
      (entry.total -
        entry.payments.reduce((sum, payment) => sum + payment.amount, 0)) *
        100,
    ) / 100;
  return (
    <>
      <WorkspaceTable
        title="Facturacion"
        caption="Consulta comprobantes, pagos aplicados y saldos pendientes."
        headings={[
          "Comprobante",
          "Fecha",
          "Orden",
          "Propietario",
          "Total",
          "Saldo",
          "Estado",
          "Acciones",
        ]}
        rows={result.data.map((entry) => ({
          id: entry.id,
          cells: [
            resultLink(
              "/gestion/documentos/comprobante/" + entry.id,
              "CMP-" + entry.invoice_number,
            ),
            formatAppointment(entry.issued_at),
            entry.work_orders ? "OT-" + entry.work_orders.order_number : "—",
            entry.work_orders?.vehicles?.customers?.full_name ?? "—",
            moneyCell(entry.total),
            entry.status === "void" ? "—" : moneyCell(balance(entry)),
            <span
              key="status"
              className={
                "status-tag " + (entry.status === "paid" ? "ready" : "approval")
              }
            >
              {states[entry.status]}
            </span>,
            open(entry.status)
              ? resultLink(
                  "/gestion/facturacion?pago=" + entry.id,
                  "Registrar pago",
                )
              : "—",
          ],
        }))}
      />
      {selected && (
        <TransactionDrawer
          kind="payment"
          id={selected.id}
          requestId={crypto.randomUUID()}
          caption={"Comprobante CMP-" + selected.invoice_number}
          balance={balance(selected)}
        />
      )}
    </>
  );
}

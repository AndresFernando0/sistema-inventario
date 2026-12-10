import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import {
  EstimateDecision,
  PrintButton,
} from "@/modules/operations/document-controls";
import { money, workshopName } from "@/modules/dashboard/data";
import { formatAppointment } from "@/modules/dashboard/sections";

const invoiceLabels = {
  pending: "Pendiente",
  partial: "Pago parcial",
  paid: "Pagado",
  void: "Anulado",
};
const estimateLabels = {
  draft: "Borrador",
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  expired: "Vencida",
};

export default async function Document({
  params,
}: {
  params: Promise<{ tipo: string; id: string }>;
}) {
  const { db, profile } = await requireStaff();
  const { tipo, id } = await params;
  if (
    profile.role === "mechanic" ||
    !z.uuid().safeParse(id).success ||
    !["presupuesto", "comprobante"].includes(tipo)
  )
    notFound();
  const invoiced = tipo === "comprobante";
  const [bill, estimate, settings] = await Promise.all([
    invoiced
      ? db
          .from("invoices")
          .select(
            "invoice_number,issued_at,status,work_orders(order_number,vehicles(make,model,plate,customers(full_name))),invoice_items(id,description,quantity,unit_price,discount,tax_rate,total),payments(amount)",
          )
          .eq("id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    !invoiced
      ? db
          .from("estimates")
          .select(
            "estimate_number,issued_at,valid_until,status,work_orders(order_number,vehicles(make,model,plate,customers(full_name))),estimate_items(id,description,quantity,unit_price,discount,tax_rate,total)",
          )
          .eq("id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    db
      .from("workshop_settings")
      .select("name,address,phone,email")
      .maybeSingle(),
  ]);
  const doc = bill.data ?? estimate.data;
  if (!doc) notFound();
  const lines = bill.data?.invoice_items ?? estimate.data?.estimate_items ?? [];
  const order = doc.work_orders;
  const paid = bill.data?.payments.reduce(
    (total, payment) => total + payment.amount,
    0,
  );
  const number = bill.data
    ? "CMP-" + bill.data.invoice_number
    : "PRE-" + estimate.data?.estimate_number;
  const status = bill.data
    ? invoiceLabels[bill.data.status]
    : estimate.data
      ? estimateLabels[estimate.data.status]
      : "";
  const total =
    Math.round(
      lines.reduce((value, line) => value + (line.total ?? 0), 0) * 100,
    ) / 100;
  return (
    <main className="content print-document">
      <section className="panel invoice-sheet">
        <header className="page-heading">
          <div>
            <h1>
              {invoiced ? "Comprobante interno" : "Cotizacion"} {number}
            </h1>
            <p>
              {settings.data?.name ?? workshopName} · {status}
            </p>
          </div>
          <PrintButton />
        </header>
        <dl className="detail-fields">
          <div>
            <dt>Emision</dt>
            <dd>{formatAppointment(doc.issued_at)}</dd>
          </div>
          <div>
            <dt>Orden</dt>
            <dd>{order ? "OT-" + order.order_number : "—"}</dd>
          </div>
          {order?.vehicles && (
            <div>
              <dt>Vehiculo</dt>
              <dd>
                {order.vehicles.make} {order.vehicles.model} ·{" "}
                {order.vehicles.plate}
              </dd>
            </div>
          )}
          {order?.vehicles?.customers && (
            <div>
              <dt>Propietario</dt>
              <dd>{order.vehicles.customers.full_name}</dd>
            </div>
          )}
          {estimate.data?.valid_until && (
            <div>
              <dt>Valido hasta</dt>
              <dd>{estimate.data.valid_until}</dd>
            </div>
          )}
        </dl>
        <div className="table-scroll">
          <table aria-label="Conceptos del documento">
            <thead>
              <tr>
                <th>Descripcion</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Descuento</th>
                <th>Impuesto</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id}>
                  <td>{line.description}</td>
                  <td>{line.quantity}</td>
                  <td>{money(line.unit_price)}</td>
                  <td>{money(line.discount)}</td>
                  <td>{line.tax_rate}%</td>
                  <td>{money(line.total ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="detail-fields">
          <div>
            <dt>Total del documento</dt>
            <dd>{money(total)}</dd>
          </div>
          {paid !== undefined && (
            <>
              <div>
                <dt>Monto pagado</dt>
                <dd>{money(paid)}</dd>
              </div>
              <div>
                <dt>Saldo</dt>
                <dd>{money(Math.round((total - paid) * 100) / 100)}</dd>
              </div>
            </>
          )}
        </dl>
        {estimate.data?.status === "pending" && <EstimateDecision id={id} />}
      </section>
    </main>
  );
}

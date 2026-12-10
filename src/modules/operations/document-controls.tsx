"use client";

import { useActionFeedback } from "@/components/feedback";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Printer } from "lucide-react";
import { money } from "@/modules/dashboard/data";
import {
  addOrderService,
  decideEstimate,
  issueEstimate,
  issueInvoice,
} from "./documents-actions";
import type { Mutation } from "@/modules/directory/actions";

export function PrintButton() {
  return (
    <button
      className="primary-button screen-only"
      onClick={() => window.print()}
    >
      <Printer size={16} />
      Imprimir o guardar PDF
    </button>
  );
}

function Feedback({ state }: { state: Mutation }) {
  return state.error ? (
    <p role="alert">{state.error}</p>
  ) : state.success ? (
    <div className="form-notice" role="status">
      Cambios guardados.
    </div>
  ) : null;
}

export function EstimateDecision({ id }: { id: string }) {
  const [state, submit, pending] = useActionState(
    decideEstimate.bind(null, id),
    {},
  );
  useActionFeedback(state, "Estado de la cotizacion actualizado.");
  return (
    <form className="order-form record-section screen-only" action={submit}>
      <label>
        Decision sobre la cotizacion
        <select name="decision">
          <option value="approved">Aprobar</option>
          <option value="rejected">Rechazar</option>
          <option value="expired">Marcar como vencida</option>
        </select>
      </label>
      <Feedback state={state} />
      <button className="primary-button" disabled={pending}>
        {pending ? "Guardando…" : "Confirmar decision"}
      </button>
    </form>
  );
}

export function OrderDocuments({
  id,
  canAdd,
  canEstimate,
  canBill,
  lines,
  services,
}: {
  id: string;
  canAdd: boolean;
  canEstimate: boolean;
  canBill: boolean;
  lines: {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
  }[];
  services: { id: string; name: string; base_price: number }[];
}) {
  const router = useRouter();
  const [line, add, adding] = useActionState(
    addOrderService.bind(null, id),
    {},
  );
  useActionFeedback(line, "Servicio agregado a la orden.");
  const [estimate, calculate, estimating] = useActionState(
    issueEstimate.bind(null, id),
    {},
  );
  useActionFeedback(estimate, "Cotizacion emitida.");
  const [invoice, bill, billing] = useActionState(
    issueInvoice.bind(null, id),
    {},
  );
  useActionFeedback(invoice, "Factura emitida.");
  useEffect(() => {
    if (estimate.id)
      router.push("/gestion/documentos/presupuesto/" + estimate.id);
    if (invoice.id)
      router.push("/gestion/documentos/comprobante/" + invoice.id);
  }, [estimate, invoice, router]);
  return (
    <section className="record-section">
      <h3>Servicios y documentos</h3>
      <div className="detail-list">
        {lines.map((item) => (
          <div className="list-item" key={item.id}>
            <div>
              <strong>{item.description}</strong>
              <small>
                {item.quantity} × {money(item.unit_price)}
              </small>
            </div>
          </div>
        ))}
      </div>
      {canAdd && (
        <form className="order-form record-section" action={add}>
          <label>
            Servicio del catalogo
            <select name="service" defaultValue="" required>
              <option value="">Selecciona un servicio</option>
              {services.map((service) => (
                <option value={service.id} key={service.id}>
                  {service.name} · {money(service.base_price)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input
              name="units"
              type="number"
              min={1}
              max={100}
              defaultValue={1}
              required
            />
          </label>
          <Feedback state={line} />
          <button className="filter-button" disabled={adding}>
            Agregar servicio
          </button>
        </form>
      )}
      {canEstimate && (
        <form className="order-form record-section" action={calculate}>
          <label>
            Vigencia de la cotizacion en dias
            <input
              name="days"
              type="number"
              min={1}
              max={365}
              defaultValue={15}
              required
            />
          </label>
          <Feedback state={estimate} />
          <button className="primary-button" disabled={estimating}>
            Generar cotizacion
          </button>
        </form>
      )}
      {canBill && (
        <form className="order-form record-section" action={bill}>
          <Feedback state={invoice} />
          <button className="primary-button" disabled={billing}>
            Emitir comprobante
          </button>
        </form>
      )}
    </section>
  );
}

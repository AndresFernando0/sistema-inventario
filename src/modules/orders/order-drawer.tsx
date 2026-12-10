"use client";

import { useActionFeedback } from "@/components/feedback";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Drawer } from "@/components/admin-shell";
import {
  statuses,
  timeZone,
  type Status,
  type Order,
} from "@/modules/dashboard/data";
import { StatusTag } from "@/modules/dashboard/panels";
import type { ReactNode } from "react";
import { OrderDocuments } from "@/modules/operations/document-controls";
import { openOrder, saveOrder } from "./actions";

type Option = { id: string; name: string };
const next: Partial<Record<Status, Status>> = {
  received: "diagnosis",
  diagnosis: "approval",
  approved: "repair",
  repair: "ready",
  ready: "done",
};

export function OpenOrderDrawer({
  vehicles,
  mechanics,
  requestId,
}: {
  vehicles: Option[];
  mechanics: Option[];
  requestId: string;
}) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(openOrder, {});
  useActionFeedback(state, "Orden de trabajo creada.");
  useEffect(() => {
    if (state.success && state.id)
      router.replace("/gestion/ordenes?detalle=" + state.id);
  }, [router, state]);
  return (
    <Drawer
      title="Nueva orden"
      description="Registra el ingreso de un vehiculo al taller."
      onClose={() => router.replace("/gestion/ordenes")}
    >
      {!vehicles.length ? (
        <p className="empty">
          Agrega un vehiculo con propietario activo.{" "}
          <Link className="text-button" href="/gestion/vehiculos?nuevo=1">
            Nuevo vehiculo
          </Link>
        </p>
      ) : (
        <form className="order-form" action={submit}>
          <input type="hidden" name="requestId" value={requestId} />
          <label>
            Vehiculo
            <select name="vehicle" defaultValue="" required>
              <option value="">Selecciona un vehiculo</option>
              {vehicles.map((entry) => (
                <option value={entry.id} key={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Motivo de ingreso
            <textarea
              name="reason"
              rows={3}
              required
              minLength={2}
              maxLength={2000}
            />
          </label>
          <label>
            Prioridad
            <select name="priority">
              <option value="normal">Normal</option>
              <option value="low">Baja</option>
              <option value="high">Alta</option>
              <option value="urgent">Urgente</option>
            </select>
          </label>
          <label>
            Mecanico asignado
            <select name="mechanic" defaultValue="">
              <option value="">Por asignar</option>
              {mechanics.map((entry) => (
                <option value={entry.id} key={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
          </label>
          {state.error && <p role="alert">{state.error}</p>}
          <button className="primary-button" disabled={pending}>
            {pending ? "Guardando…" : "Guardar orden"}
          </button>
        </form>
      )}
    </Drawer>
  );
}

export function OrderDrawer({
  order,
  diagnosis,
  notes,
  history,
  office,
  services,
  lines,
  parts,
  closeHref,
}: {
  order: Order;
  diagnosis: string | null;
  notes: string | null;
  office: boolean;
  parts?: ReactNode;
  closeHref: string;
  services: { id: string; name: string; base_price: number }[];
  lines: {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
  }[];
  history: {
    id: number;
    status: Status;
    notes: string | null;
    created_at: string;
  }[];
}) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(
    saveOrder.bind(null, order.id),
    {},
  );
  useActionFeedback(state, "Orden de trabajo actualizada.");
  const candidate = next[order.status];
  const closed = order.status === "done" || order.status === "cancelled";
  const improved =
    candidate &&
    (office ||
      ["diagnosis", "approval", "repair", "ready"].includes(candidate));
  return (
    <Drawer
      title={order.number}
      description={order.vehicle + " · " + order.plate}
      onClose={() => router.replace(closeHref)}
    >
      <div className="catalog-detail-actions">
        <StatusTag status={order.status} />
        <span>{order.progress}% completado</span>
      </div>
      <dl className="detail-fields">
        <div>
          <dt>Motivo de ingreso</dt>
          <dd>{order.service}</dd>
        </div>
        <div>
          <dt>Mecanico</dt>
          <dd>{order.mechanic ?? "Por asignar"}</dd>
        </div>
        {order.customer && (
          <div>
            <dt>Propietario</dt>
            <dd>{order.customer}</dd>
          </div>
        )}
      </dl>
      {closed ? (
        <div className="record-section">
          <h3>Diagnostico</h3>
          <p>{diagnosis || "Sin diagnostico registrado."}</p>
        </div>
      ) : (
        <form key={order.status} action={submit} className="order-form">
          <input type="hidden" name="expected" value={order.status} />
          <label>
            Diagnostico tecnico
            <textarea
              name="diagnosis"
              rows={4}
              maxLength={4000}
              defaultValue={diagnosis ?? ""}
            />
          </label>
          <label>
            Estado
            <select name="status" defaultValue={order.status}>
              <option value={order.status}>
                {statuses[order.status].label}
              </option>
              {improved && (
                <option value={candidate}>{statuses[candidate].label}</option>
              )}
              {office && <option value="cancelled">Cancelado</option>}
            </select>
          </label>
          <label>
            Progreso (%)
            <input
              name="progress"
              type="number"
              min={0}
              max={100}
              required
              defaultValue={order.progress}
            />
          </label>
          <label>
            Observaciones
            <textarea
              name="notes"
              rows={2}
              maxLength={2000}
              defaultValue={notes ?? ""}
            />
          </label>
          {state.error && <p role="alert">{state.error}</p>}
          {state.success && (
            <p className="form-notice" role="status">
              Orden actualizada.
            </p>
          )}
          <button className="primary-button" disabled={pending}>
            {pending ? "Guardando…" : "Actualizar orden"}
          </button>
        </form>
      )}
      {parts}
      <OrderDocuments
        id={order.id}
        lines={lines}
        services={services}
        canAdd={
          office && ["received", "diagnosis", "approval"].includes(order.status)
        }
        canEstimate={office && ["diagnosis", "approval"].includes(order.status)}
        canBill={office && ["ready", "done"].includes(order.status)}
      />
      <section className="record-section">
        <h3>Historial de estados</h3>
        <div className="detail-list">
          {history.map((entry) => (
            <div className="list-item" key={entry.id}>
              <div>
                <strong>{statuses[entry.status].label}</strong>
                <small>
                  {new Intl.DateTimeFormat("es-HN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone,
                  }).format(new Date(entry.created_at))}
                  {entry.notes ? " · " + entry.notes : ""}
                </small>
              </div>
            </div>
          ))}
        </div>
      </section>
    </Drawer>
  );
}

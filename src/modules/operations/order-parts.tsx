"use client";

import { useActionFeedback } from "@/components/feedback";

import { useActionState } from "react";
import { money } from "@/modules/dashboard/data";
import { addPart, confirmConsumption } from "./parts-actions";
import type { Mutation } from "@/modules/directory/actions";

function Feedback({ state }: { state: Mutation }) {
  if (state.error) return <p role="alert">{state.error}</p>;
  return state.success ? (
    <div role="status" className="form-notice">
      Registro actualizado.
    </div>
  ) : null;
}

function Consume({ line }: { line: string }) {
  const [state, action, pending] = useActionState(
    confirmConsumption.bind(null, line),
    {},
  );
  useActionFeedback(state, "Consumo de repuesto confirmado.");
  return (
    <form className="order-form" action={action}>
      <Feedback state={state} />
      <button className="filter-button" disabled={pending}>
        {pending ? "Guardando…" : "Confirmar consumo"}
      </button>
    </form>
  );
}

export function OrderParts({
  orderId,
  lines,
  parts,
  editable,
  consuming,
}: {
  orderId: string;
  lines: {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
    consumed: boolean;
  }[];
  parts: { id: string; name: string; sale_price: number; stock: number }[];
  editable: boolean;
  consuming: boolean;
}) {
  const [state, action, pending] = useActionState(
    addPart.bind(null, orderId),
    {},
  );
  useActionFeedback(state, "Repuesto agregado a la orden.");
  return (
    <section className="record-section">
      <h3>Repuestos de la orden</h3>
      {lines.length ? (
        <div className="detail-list">
          {lines.map((item) => (
            <div className="list-item" key={item.id}>
              <div>
                <strong>{item.description}</strong>
                <small>
                  {item.quantity} × {money(item.unit_price)}
                  {item.consumed ? " · Consumo confirmado" : ""}
                </small>
              </div>
              {consuming && !item.consumed && <Consume line={item.id} />}
            </div>
          ))}
        </div>
      ) : (
        <p>Sin repuestos asociados.</p>
      )}
      {editable && (
        <form className="order-form record-section" action={action}>
          <label>
            Repuesto
            <select name="part" defaultValue="" required>
              <option value="">Selecciona un repuesto</option>
              {parts.map((part) => (
                <option key={part.id} value={part.id}>
                  {part.name} · {part.stock} disponibles
                </option>
              ))}
            </select>
          </label>
          <label>
            Cantidad
            <input
              name="quantity"
              type="number"
              min={1}
              max={100}
              defaultValue={1}
              required
            />
          </label>
          <Feedback state={state} />
          <button className="filter-button" disabled={pending}>
            {pending ? "Guardando…" : "Agregar repuesto"}
          </button>
        </form>
      )}
    </section>
  );
}

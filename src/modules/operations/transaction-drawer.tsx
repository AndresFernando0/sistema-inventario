"use client";

import { useActionFeedback } from "@/components/feedback";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { Drawer } from "@/components/admin-shell";
import { registerMovement, registerPayment } from "./actions";

export function TransactionDrawer({
  kind,
  id,
  requestId,
  caption,
  balance,
}: {
  kind: "payment" | "movement";
  id: string;
  requestId: string;
  caption: string;
  balance?: number;
}) {
  const router = useRouter();
  const payment = kind === "payment";
  const close = payment ? "/gestion/facturacion" : "/gestion/inventario";
  const action = payment ? registerPayment : registerMovement;
  const [state, submit, pending] = useActionState(action.bind(null, id), {});
  useActionFeedback(
    state,
    payment ? "Pago registrado." : "Movimiento de inventario registrado.",
  );
  useEffect(() => {
    if (state.success) router.replace(close, { scroll: false });
  }, [close, router, state]);
  return (
    <Drawer
      title={payment ? "Registrar pago" : "Registrar movimiento"}
      description={caption}
      onClose={() => router.replace(close, { scroll: false })}
    >
      <form className="order-form" action={submit}>
        <input type="hidden" name="request" value={requestId} />
        {payment ? (
          <>
            <label>
              Importe del pago (L)
              <input
                name="amount"
                type="number"
                step=".01"
                min=".01"
                max={balance}
                required
              />
            </label>
            <label>
              Metodo de pago
              <select name="method">
                <option value="cash">Efectivo</option>
                <option value="card">Tarjeta</option>
                <option value="transfer">Transferencia</option>
                <option value="other">Otros</option>
              </select>
            </label>
          </>
        ) : (
          <>
            <label>
              Tipo de movimiento
              <select name="kind">
                <option value="entry">Entrada</option>
                <option value="exit">Salida</option>
                <option value="adjustment">Ajuste</option>
              </select>
            </label>
            <label>
              Cantidad
              <input
                name="quantity"
                type="number"
                min={-1000000}
                max={1000000}
                step="1"
                required
              />
            </label>
            <label>
              Observaciones
              <textarea name="notes" rows={3} maxLength={2000} />
            </label>
          </>
        )}
        {state.error && <p role="alert">{state.error}</p>}
        <button className="primary-button" disabled={pending}>
          {pending
            ? "Guardando…"
            : payment
              ? "Guardar pago"
              : "Guardar movimiento"}
        </button>
      </form>
    </Drawer>
  );
}

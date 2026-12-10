"use client";

import { useActionFeedback } from "@/components/feedback";

import { useActionState } from "react";
import { updateWorkshop } from "./settings-actions";

export function WorkshopForm({
  data,
}: {
  data: {
    name: string;
    address: string | null;
    phone: string | null;
    email: string | null;
    tax_rate: number;
  };
}) {
  const [state, action, pending] = useActionState(updateWorkshop, {});
  useActionFeedback(state, "Configuracion del taller guardada.");
  return (
    <form className="order-form catalog-form settings-fields" action={action}>
      <label>
        Nombre del taller
        <input name="name" defaultValue={data.name} required maxLength={120} />
      </label>
      <label>
        Impuesto (%)
        <input
          name="tax"
          type="number"
          defaultValue={data.tax_rate}
          min={0}
          max={100}
          step=".01"
          required
        />
      </label>
      <label>
        Telefono
        <input
          name="phone"
          type="tel"
          defaultValue={data.phone ?? ""}
          maxLength={35}
        />
      </label>
      <label>
        Correo electronico
        <input
          name="email"
          type="email"
          defaultValue={data.email ?? ""}
          maxLength={254}
        />
      </label>
      <label className="field-wide">
        Direccion
        <input
          name="address"
          defaultValue={data.address ?? ""}
          maxLength={250}
        />
      </label>
      <div className="field-wide form-footer">
        {state.error && <p role="alert">{state.error}</p>}
        {state.success && (
          <div className="form-notice" role="status">
            Configuracion guardada.
          </div>
        )}
        <button className="primary-button" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}

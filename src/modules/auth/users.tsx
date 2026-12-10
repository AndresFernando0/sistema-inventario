"use client";

import { useActionFeedback } from "@/components/feedback";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Drawer } from "@/components/admin-shell";
import { roleLabel, type Role } from "@/modules/directory/catalog";
import { createStaff, updateStaff } from "./admin-actions";

export function UserForm({
  target,
  mechanics,
}: {
  target?: { id: string; full_name: string; role: Role; active: boolean };
  mechanics: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [state, submit, pending] = useActionState(
    target ? updateStaff.bind(null, target.id) : createStaff,
    {},
  );
  useActionFeedback(state, target ? "Usuario actualizado." : "Usuario creado.");
  return (
    <Drawer
      title={target ? "Editar usuario" : "Nuevo usuario"}
      description="Administra el acceso del personal de MotorFlow."
      onClose={() => router.replace("/gestion/usuarios")}
    >
      <form className="order-form" action={submit}>
        <label>
          Nombre completo
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={target?.full_name}
          />
        </label>
        {!target && (
          <>
            <label>
              Correo electronico
              <input name="email" type="email" required maxLength={254} />
            </label>
            <label>
              Contraseña temporal
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
              />
            </label>
          </>
        )}
        <label>
          Rol
          <select name="role" defaultValue={target?.role ?? "reception"}>
            {Object.entries(roleLabel).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {target ? (
          <label>
            Acceso
            <select name="active" defaultValue={String(target.active)}>
              <option value="true">Activo</option>
              <option value="false">Desactivado</option>
            </select>
          </label>
        ) : (
          <label>
            Ficha de mecanico (opcional)
            <select name="mechanicId">
              <option value="">Sin asociacion</option>
              {mechanics.map((mechanic) => (
                <option value={mechanic.id} key={mechanic.id}>
                  {mechanic.full_name}
                </option>
              ))}
            </select>
          </label>
        )}
        {state.error && <p role="alert">{state.error}</p>}
        {state.success && (
          <div className="form-notice" role="status">
            Cuenta {target ? "actualizada" : "creada"}.
          </div>
        )}
        <button className="primary-button" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cuenta"}
        </button>
      </form>
    </Drawer>
  );
}

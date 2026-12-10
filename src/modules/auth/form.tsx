"use client";

import { useActionFeedback } from "@/components/feedback";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, Gauge } from "lucide-react";
import { requestRecovery, resetPassword, signIn } from "./actions";

const variants = {
  login: {
    title: "Iniciar sesion",
    description: "Accede al espacio de trabajo de tu taller.",
    action: signIn,
    button: "Entrar a MotorFlow",
  },
  recover: {
    title: "Recuperar contraseña",
    description: "Recibe un enlace para restablecer el acceso a tu cuenta.",
    action: requestRecovery,
    button: "Enviar enlace",
  },
  reset: {
    title: "Nueva contraseña",
    description: "Elige una nueva contraseña para tu cuenta.",
    action: resetPassword,
    button: "Guardar contraseña",
  },
};

export function AuthForm({
  kind,
  notice,
}: {
  kind: keyof typeof variants;
  notice?: string;
}) {
  const { title, description, action, button } = variants[kind];
  const [state, submit, pending] = useActionState(action, {});
  useActionFeedback(state);
  return (
    <main className="auth-page">
      <div className="auth-brand">
        <div className="brand-mark">
          <Gauge size={25} />
        </div>
        <div>
          <strong>MotorFlow</strong>
          <small>Gestion de talleres</small>
        </div>
      </div>
      <section className="panel auth-card">
        <h1>{title}</h1>
        <p>{description}</p>
        <form className="order-form" action={submit}>
          {kind !== "reset" && (
            <label>
              Correo electronico
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
          )}
          {kind !== "recover" && (
            <label>
              Contraseña
              <input
                name="password"
                type="password"
                autoComplete={
                  kind === "login" ? "current-password" : "new-password"
                }
                minLength={kind === "reset" ? 12 : undefined}
                maxLength={128}
                required
              />
            </label>
          )}
          {kind === "reset" && (
            <label>
              Confirmar contraseña
              <input
                name="confirmation"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
            </label>
          )}
          {state.error && <p role="alert">{state.error}</p>}
          {(state.message || notice) && (
            <div className="form-notice" role="status">
              {state.message || notice}
            </div>
          )}
          <button className="primary-button" disabled={pending}>
            {pending ? "Procesando…" : button}
            <ArrowRight size={16} />
          </button>
        </form>
        {kind === "login" ? (
          <Link className="text-button" href="/recuperar">
            Recuperar contraseña
          </Link>
        ) : (
          <Link className="text-button" href="/ingresar">
            Volver a iniciar sesion
          </Link>
        )}
      </section>
    </main>
  );
}

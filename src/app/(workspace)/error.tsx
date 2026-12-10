"use client";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main className="content">
      <div className="panel directory-empty" role="alert">
        <strong>No se pudo cargar el espacio de trabajo</strong>
        <p>Comprueba el acceso a Supabase y vuelve a intentarlo.</p>
        <button className="primary-button" onClick={reset}>
          Reintentar
        </button>
      </div>
    </main>
  );
}

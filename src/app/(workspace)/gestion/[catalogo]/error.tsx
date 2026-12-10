"use client";

export default function CatalogError({ reset }: { reset: () => void }) {
  return (
    <main className="content">
      <div className="panel directory-empty" role="alert">
        <strong>No se pudieron cargar los registros</strong>
        <p>Comprueba la conexion con Supabase local y vuelve a intentarlo.</p>
        <button className="primary-button" onClick={reset}>
          Reintentar
        </button>
      </div>
    </main>
  );
}

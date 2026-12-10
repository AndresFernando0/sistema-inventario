import Link from "next/link";

export default function WorkspaceNotFound() {
  return (
    <main className="content">
      <section className="panel directory-panel">
        <div className="panel-head">
          <div>
            <h1>Pagina no disponible</h1>
            <p>Revisa el enlace o vuelve al Dashboard para continuar.</p>
          </div>
          <Link className="filter-button" href="/">
            Volver al Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}

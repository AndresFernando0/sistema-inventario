import Link from "next/link";
import { requireStaff } from "@/lib/supabase/session";
import { SearchForm } from "@/modules/search/form";
import { searchWorkspace } from "@/modules/search/queries";
import { resultKinds, searchHref } from "@/modules/search/types";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { db } = await requireStaff();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 75) : "";
  const results = await searchWorkspace(db, q, 24);
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Buscar en MotorFlow</h1>
          <p>Encuentra vehiculos, propietarios y ordenes de trabajo.</p>
        </div>
      </div>
      <section className="panel directory-panel">
        <SearchForm key={q} initial={q} />
        <div className="detail-list search-catalog-results">
          {results.map((result) => (
            <Link
              className="list-item"
              key={result.kind + result.id}
              href={searchHref(result)}
            >
              <div>
                <strong>{result.label}</strong>
                <small>{result.detail}</small>
              </div>
              <span className="status-tag diagnosis">
                {resultKinds[result.kind]}
              </span>
            </Link>
          ))}
          {q && !results.length && (
            <p className="empty">No hay resultados para esta busqueda.</p>
          )}
        </div>
      </section>
    </main>
  );
}

import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/supabase/session";
import { dashboardData, parsePeriod } from "@/modules/dashboard/queries";
import { RevenueChart } from "@/modules/dashboard/charts";
import { periods } from "@/modules/dashboard/data";

export default async function Reports({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin") notFound();
  const period = parsePeriod((await searchParams).periodo);
  const data = await dashboardData(db, period, true);
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Reportes</h1>
          <p>
            Revisa los pagos recibidos y los costos de repuestos consumidos.
          </p>
        </div>
        <form
          className="directory-filters report-filter"
          action="/gestion/reportes"
        >
          <select
            aria-label="Periodo del reporte"
            name="periodo"
            defaultValue={period}
          >
            {Object.entries(periods).map(([id, entry]) => (
              <option key={id} value={id}>
                {entry.label}
              </option>
            ))}
          </select>
          <button className="filter-button">Aplicar</button>
          <a
            className="filter-button"
            href={"/gestion/reportes/exportar?periodo=" + period}
          >
            Exportar CSV
          </a>
        </form>
      </div>
      <RevenueChart summary={data.summary} />
    </main>
  );
}

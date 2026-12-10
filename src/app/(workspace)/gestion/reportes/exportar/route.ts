import { staffSession } from "@/lib/supabase/session";
import { dashboardData, parsePeriod } from "@/modules/dashboard/queries";

function cell(value: string | number) {
  const text = String(value);
  return '"' + text.replaceAll('"', '""') + '"';
}

export async function GET(request: Request) {
  const session = await staffSession();
  if (!session) return new Response(null, { status: 401 });
  if (session.profile.role !== "admin")
    return new Response(null, { status: 403 });
  const period = parsePeriod(
    new URL(request.url).searchParams.get("periodo") ?? undefined,
  );
  const data = await dashboardData(session.db, period, true);
  const rows = [
    [
      "Periodo",
      "Pagos recibidos (HNL)",
      "Costo de repuestos consumidos (HNL)",
      "Diferencia (HNL)",
    ],
    ...data.summary.points.map((item) => [
      item.label,
      item.ingresos,
      item.costos,
      item.ingresos - item.costos,
    ]),
  ];
  return new Response(
    "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="motorflow-finanzas.csv"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}

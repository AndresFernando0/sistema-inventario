import { Dashboard } from "@/modules/dashboard/dashboard";
import { dashboardData, parsePeriod } from "@/modules/dashboard/queries";
import { requireStaff } from "@/lib/supabase/session";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { db, profile } = await requireStaff();
  const { periodo } = await searchParams;
  const office = profile.role !== "mechanic";
  const finance = profile.role === "admin";
  return (
    <Dashboard
      data={await dashboardData(db, parsePeriod(periodo), finance)}
      office={office}
      finance={finance}
    />
  );
}

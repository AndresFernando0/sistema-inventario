import type { ReactNode } from "react";
import { requireStaff } from "@/lib/supabase/session";
import { WorkspaceShell } from "@/components/workspace-shell";
import { workshopName } from "@/modules/dashboard/data";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { db, profile } = await requireStaff();
  const [workshop, notifications] = await Promise.all([
    db.from("workshop_settings").select("name").maybeSingle(),
    db
      .from("notifications")
      .select("id,title,message,read_at")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  return (
    <WorkspaceShell
      name={profile.full_name}
      role={profile.role}
      workshop={workshop.data?.name ?? workshopName}
      notifications={notifications.data ?? []}
    >
      {children}
    </WorkspaceShell>
  );
}

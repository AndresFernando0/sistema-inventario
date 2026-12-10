import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { serverClient } from "./server";

export const staffSession = cache(async () => {
  const db = await serverClient();
  if (!db) return null;
  const { data } = await db.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const { data: profile } = await db
    .from("profiles")
    .select("id,full_name,role,active")
    .eq("id", id)
    .eq("active", true)
    .maybeSingle();
  return profile ? { db, profile } : null;
});

export async function requireStaff() {
  const session = await staffSession();
  if (!session) redirect("/ingresar");
  return session;
}

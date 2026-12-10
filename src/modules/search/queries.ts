import "server-only";
import type { Db } from "@/modules/dashboard/queries";
import type { SearchResult } from "./types";

export async function searchWorkspace(
  db: Db,
  q: string,
  take: number,
): Promise<SearchResult[]> {
  if (q.trim().length < 2 && !/^\d$/.test(q)) return [];
  const { data, error } = await db.rpc("search_workspace", {
    term: q,
    result_limit: take,
  });
  if (error) throw new Error("No se pudo completar la busqueda.");
  return data.filter((row): row is SearchResult =>
    ["orden", "vehiculo", "propietario"].includes(row.kind),
  );
}

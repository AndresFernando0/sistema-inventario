import { staffSession } from "@/lib/supabase/session";
import { searchWorkspace } from "@/modules/search/queries";

export async function GET(request: Request) {
  const session = await staffSession();
  const headers = { "Cache-Control": "private, no-store" };
  if (!session) return Response.json([], { status: 401, headers });
  const q =
    new URL(request.url).searchParams.get("q")?.trim().slice(0, 75) ?? "";
  try {
    return Response.json(await searchWorkspace(session.db, q, 6), { headers });
  } catch {
    return Response.json([], { status: 503, headers });
  }
}

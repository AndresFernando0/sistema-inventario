import { z } from "zod";
import { staffSession } from "@/lib/supabase/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await staffSession();
  const { id } = await params;
  if (!session || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const { db } = session;
  const { data: photo } = await db
    .from("vehicle_photos")
    .select("object_path")
    .eq("id", id)
    .maybeSingle();
  if (!photo) return new Response(null, { status: 404 });
  const { data: file, error } = await db.storage
    .from("vehicle-photos")
    .download(photo.object_path);
  if (
    error ||
    !file ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    return new Response(null, { status: 404 });
  }
  return new Response(file, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

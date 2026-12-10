import { type NextRequest, NextResponse } from "next/server";
import { appOrigin } from "@/lib/supabase/config";
import { serverClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const db = code ? await serverClient() : null;
  if (!db || !code)
    return NextResponse.redirect(new URL("/recuperar?error=enlace", appOrigin));
  const { data, error } = await db.auth.exchangeCodeForSession(code);
  if (error || !data.user)
    return NextResponse.redirect(new URL("/recuperar?error=enlace", appOrigin));
  const response = NextResponse.redirect(new URL("/restablecer", appOrigin));
  response.cookies.set("motorflow-recovery", data.user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 900,
    secure: new URL(appOrigin).protocol === "https:",
  });
  return response;
}

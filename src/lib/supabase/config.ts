import "server-only";

const authorizedOrigin = "https://bpdyegwtnzcuufotbylv.supabase.co";

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (url !== authorizedOrigin) {
    throw new Error(
      "SUPABASE_URL debe corresponder al proyecto autorizado de MotorFlow",
    );
  }
  return { url, key };
}

export const appOrigin =
  process.env.MOTORFLOW_ORIGIN ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : "http://127.0.0.1:3100");

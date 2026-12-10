import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.MOTORFLOW_BOOTSTRAP_EMAIL;
const password = process.env.MOTORFLOW_BOOTSTRAP_PASSWORD;
const name = process.env.MOTORFLOW_BOOTSTRAP_NAME ?? "Administrador MotorFlow";

if (
  !url ||
  new URL(url).origin !== "https://bpdyegwtnzcuufotbylv.supabase.co" ||
  !key ||
  !email ||
  !password ||
  password.length < 12
) {
  throw new Error(
    "Configura el proyecto Supabase autorizado y las variables MOTORFLOW_BOOTSTRAP_EMAIL y MOTORFLOW_BOOTSTRAP_PASSWORD (mínimo 12 caracteres).",
  );
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const existing = await db
  .from("profiles")
  .select("id")
  .eq("role", "admin")
  .eq("active", true)
  .limit(1)
  .maybeSingle();
if (existing.error) throw new Error(existing.error.message);
if (existing.data)
  throw new Error(
    "Ya existe un administrador activo. Usa Usuarios y permisos para crear más cuentas.",
  );

const { data, error } = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (error || !data.user) throw new Error(error?.message ?? "Cuenta no creada");
const id = data.user.id;
const profile = await db
  .from("profiles")
  .insert({ id, full_name: name, role: "admin" });
if (profile.error) {
  await db.auth.admin.deleteUser(id);
  throw new Error(profile.error.message);
}
console.log("Administrador inicial creado.");

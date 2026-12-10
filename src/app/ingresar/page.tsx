import { redirect } from "next/navigation";
import { AuthForm } from "@/modules/auth/form";
import { staffSession } from "@/lib/supabase/session";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ clave?: string }>;
}) {
  if (await staffSession()) redirect("/");
  const { clave } = await searchParams;
  return (
    <AuthForm
      kind="login"
      notice={
        clave === "actualizada"
          ? "Contraseña actualizada. Inicia sesion de nuevo."
          : undefined
      }
    />
  );
}

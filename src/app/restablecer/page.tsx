import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/modules/auth/form";

export default async function ResetPassword() {
  if (!(await cookies()).has("motorflow-recovery")) redirect("/recuperar");
  return <AuthForm kind="reset" />;
}

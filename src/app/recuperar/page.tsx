import { AuthForm } from "@/modules/auth/form";

export default async function Recovery({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <AuthForm
      kind="recover"
      notice={
        error
          ? "El enlace no es valido o caduco. Solicita uno nuevo."
          : undefined
      }
    />
  );
}

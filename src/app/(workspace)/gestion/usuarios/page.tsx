import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { requireStaff } from "@/lib/supabase/session";
import { roleLabel } from "@/modules/directory/catalog";
import { UserForm } from "@/modules/auth/users";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string; nuevo?: string }>;
}) {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin") notFound();
  const { editar, nuevo } = await searchParams;
  const [users, available] = await Promise.all([
    db.from("profiles").select("id,full_name,role,active").order("full_name"),
    nuevo === "1"
      ? db
          .from("mechanics")
          .select("id,full_name")
          .is("profile_id", null)
          .eq("active", true)
          .order("full_name")
      : Promise.resolve({ data: [] }),
  ]);
  if (users.error) throw new Error("No se pudieron consultar los perfiles");
  const target = users.data.find(
    (user) => user.id === editar && user.id !== profile.id,
  );
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Usuarios y permisos</h1>
          <p>Gestiona las cuentas del taller y sus niveles de acceso.</p>
        </div>
        <Link className="primary-button" href="/gestion/usuarios?nuevo=1">
          <Plus size={17} />
          Nuevo usuario
        </Link>
      </div>
      <section className="panel directory-panel">
        <div className="panel-head">
          <div>
            <h2>Personal autorizado</h2>
            <p>{users.data.length} cuentas</p>
          </div>
        </div>
        <div className="table-scroll">
          <table aria-label="Usuarios y permisos">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Acceso</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.data.map((user) => (
                <tr key={user.id}>
                  <td className="record-name">{user.full_name}</td>
                  <td>{roleLabel[user.role]}</td>
                  <td>
                    <span
                      className={
                        "status-tag " + (user.active ? "ready" : "done")
                      }
                    >
                      {user.active ? "Activo" : "Desactivado"}
                    </span>
                  </td>
                  <td>
                    {user.id !== profile.id && (
                      <Link
                        className="text-button"
                        href={"/gestion/usuarios?editar=" + user.id}
                      >
                        Editar permisos
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {(target || nuevo === "1") && (
        <UserForm
          key={target?.id ?? "new"}
          target={target}
          mechanics={available.data ?? []}
        />
      )}
    </main>
  );
}

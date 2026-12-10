import Link from "next/link";
import { WorkshopForm } from "@/modules/operations/workshop-form";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/supabase/session";

export default async function Settings() {
  const { db, profile } = await requireStaff();
  if (profile.role === "mechanic") notFound();
  const { data, error } = await db
    .from("workshop_settings")
    .select("*")
    .maybeSingle();
  if (error) throw new Error("No se pudo consultar la configuracion");
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Configuracion</h1>
          <p>Datos generales y preferencias del taller.</p>
        </div>
        {profile.role === "admin" && (
          <Link className="primary-button" href="/gestion/usuarios">
            Usuarios y permisos
          </Link>
        )}
      </div>
      <section className="panel directory-panel">
        <div className="panel-head">
          <h2>Datos del taller</h2>
        </div>
        {data ? (
          <dl className="detail-fields settings-fields">
            <div>
              <dt>Nombre</dt>
              <dd>{data.name}</dd>
            </div>
            <div>
              <dt>Moneda</dt>
              <dd>{data.currency === "HNL" ? "Lempiras" : data.currency}</dd>
            </div>
            <div>
              <dt>Zona horaria</dt>
              <dd>{data.time_zone}</dd>
            </div>
            <div>
              <dt>Impuesto</dt>
              <dd>{data.tax_rate}%</dd>
            </div>
          </dl>
        ) : (
          <p className="empty">El taller aun no tiene configuracion.</p>
        )}
        {data && profile.role === "admin" && <WorkshopForm data={data} />}
      </section>
      {profile.role === "admin" && (
        <section className="panel directory-panel">
          <div className="panel-head">
            <div>
              <h2>Servicios de Agenda</h2>
              <p>Los servicios activos aparecen al crear o editar una cita.</p>
            </div>
            <Link className="filter-button" href="/gestion/servicios">
              Administrar servicios
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

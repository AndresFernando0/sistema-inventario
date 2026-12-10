"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { AdminShell, Drawer } from "./admin-shell";
import { signOut } from "@/modules/auth/actions";
import { roleLabel, type Role } from "@/modules/directory/catalog";

const paths: Record<string, string> = {
  Dashboard: "/",
  "Ordenes de trabajo": "/gestion/ordenes",
  Agenda: "/gestion/agenda",
  Vehiculos: "/gestion/vehiculos",
  Propietarios: "/gestion/propietarios",
  Mecanicos: "/gestion/mecanicos",
  Servicios: "/gestion/servicios",
  Cotizaciones: "/gestion/presupuestos",
  Inventario: "/gestion/inventario",
  Facturacion: "/gestion/facturacion",
  Reportes: "/gestion/reportes",
  Repuestos: "/gestion/repuestos",
  Proveedores: "/gestion/proveedores",
  Configuracion: "/gestion/configuracion",
  "Usuarios y permisos": "/gestion/usuarios",
  Buscar: "/gestion/buscar",
};

export function WorkspaceShell({
  children,
  name,
  role,
  workshop,
  notifications,
}: {
  children: ReactNode;
  name: string;
  role: Role;
  workshop: string;
  notifications: {
    id: string;
    title: string;
    message: string | null;
    read_at: string | null;
  }[];
}) {
  const router = useRouter();
  const path = usePathname();
  const [panel, setPanel] = useState<string | null>(null);
  const search = useCallback(() => router.push(paths.Buscar), [router]);
  const active =
    Object.entries(paths).find(([, route]) => route === path)?.[0] ??
    "Dashboard";
  const allowed =
    role === "mechanic"
      ? [
          "Dashboard",
          "Ordenes de trabajo",
          "Agenda",
          "Vehiculos",
          "Mecanicos",
          "Servicios",
        ]
      : Object.keys(paths).filter(
          (title) =>
            role === "admin" ||
            ![
              "Reportes",
              "Inventario",
              "Repuestos",
              "Proveedores",
              "Usuarios y permisos",
            ].includes(title),
        );

  function go(title: string) {
    const route = paths[title];
    if (route) router.push(route);
    else setPanel(title);
  }

  return (
    <AdminShell
      active={active}
      roleName={roleLabel[role]}
      name={name}
      workshop={workshop}
      unread={notifications.some((entry) => !entry.read_at)}
      allowed={allowed}
      onNavigate={go}
      onSearch={search}
    >
      {children}
      {panel && (
        <Drawer
          title={panel}
          description={workshop}
          onClose={() => setPanel(null)}
        >
          {panel === "Perfil" ? (
            <div className="detail-list">
              <div className="list-item">
                <div>
                  <strong>{name}</strong>
                  <small>{roleLabel[role]}</small>
                </div>
              </div>
              {role === "admin" && (
                <Link
                  className="text-button"
                  href={paths["Usuarios y permisos"]}
                  onClick={() => setPanel(null)}
                >
                  Usuarios y permisos <ArrowRight size={15} />
                </Link>
              )}
              <form action={signOut}>
                <button className="primary-button">Cerrar sesion</button>
              </form>
            </div>
          ) : panel === "Notificaciones" ? (
            <div className="detail-list">
              {notifications.length ? (
                notifications.map((entry) => (
                  <div className="list-item" key={entry.id}>
                    <div>
                      <strong>{entry.title}</strong>
                      <small>{entry.message}</small>
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty">No tienes notificaciones.</p>
              )}
            </div>
          ) : (
            <p>
              Abre un modulo desde el menu o usa el buscador para localizar una
              orden, un vehiculo o un propietario.
            </p>
          )}
        </Drawer>
      )}
    </AdminShell>
  );
}

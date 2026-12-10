import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { z } from "zod";
import { requireStaff } from "@/lib/supabase/session";
import { recentOrders } from "@/modules/dashboard/queries";
import { statuses, type Status } from "@/modules/dashboard/data";
import { OrderParts } from "@/modules/operations/order-parts";
import { Kanban } from "@/modules/orders/kanban";
import { StatusTag } from "@/modules/dashboard/panels";
import { OpenOrderDrawer, OrderDrawer } from "@/modules/orders/order-drawer";

export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string;
    detalle?: string;
    nuevo?: string;
    vista?: string;
  }>;
}) {
  const { db, profile } = await requireStaff();
  const { estado, detalle, nuevo, vista } = await searchParams;
  const board = vista === "tablero";
  const office = profile.role !== "mechanic";
  const selected =
    detalle && z.uuid().safeParse(detalle).success ? detalle : undefined;
  const status =
    estado && Object.hasOwn(statuses, estado) ? (estado as Status) : undefined;
  const creating = office && nuevo === "1" && !selected;
  const [
    orders,
    selectedOrders,
    info,
    history,
    vehicles,
    mechanics,
    lines,
    services,
    partLines,
    availableParts,
  ] = await Promise.all([
    recentOrders(db, 50, undefined, status),
    selected ? recentOrders(db, 1, selected) : Promise.resolve([]),
    selected
      ? db
          .from("work_orders")
          .select("diagnosis,notes")
          .eq("id", selected)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    selected
      ? db
          .from("work_order_history")
          .select("id,status,notes,created_at")
          .eq("order_id", selected)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    creating
      ? db
          .from("vehicles")
          .select("id,make,model,plate,customers!inner(active)")
          .eq("active", true)
          .eq("customers.active", true)
          .order("make")
          .limit(500)
      : Promise.resolve({ data: [] }),
    creating
      ? db
          .from("mechanics")
          .select("id,full_name")
          .eq("active", true)
          .order("full_name")
          .limit(500)
      : Promise.resolve({ data: [] }),
    selected
      ? db
          .from("work_order_services")
          .select("id,description,quantity,unit_price")
          .eq("order_id", selected)
      : Promise.resolve({ data: [] }),
    selected && office
      ? db
          .from("services")
          .select("id,name,base_price")
          .eq("active", true)
          .order("name")
          .limit(500)
      : Promise.resolve({ data: [] }),
    selected
      ? db
          .from("work_order_parts")
          .select("id,description,quantity,unit_price,inventory_movements(id)")
          .eq("order_id", selected)
      : Promise.resolve({ data: [] }),
    selected && profile.role === "admin"
      ? db
          .from("parts")
          .select("id,name,sale_price,stock")
          .eq("active", true)
          .order("name")
          .limit(500)
      : Promise.resolve({ data: [] }),
  ]);
  const current = selectedOrders[0];
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>Ordenes de trabajo</h1>
          <p>Recibe vehiculos y sigue el progreso de cada reparacion.</p>
        </div>
        {office && (
          <Link className="primary-button" href="/gestion/ordenes?nuevo=1">
            <Plus size={17} />
            Nueva orden
          </Link>
        )}
      </div>
      <div className="work-view-controls">
        <Link
          className="filter-button"
          aria-current={board ? undefined : "page"}
          href="/gestion/ordenes"
        >
          Tabla
        </Link>
        <Link
          className="filter-button"
          aria-current={board ? "page" : undefined}
          href="/gestion/ordenes?vista=tablero"
        >
          Tablero
        </Link>
      </div>
      {board ? (
        <Kanban orders={orders} />
      ) : (
        <section className="panel directory-panel">
          <div className="panel-head">
            <div>
              <h2>Ordenes recientes</h2>
              <p>Ultimas 50 ordenes visibles para tu cuenta</p>
            </div>
          </div>
          <form className="directory-filters" action="/gestion/ordenes">
            <label>
              <span className="sr-only">Estado</span>
              <select name="estado" defaultValue={estado ?? ""}>
                <option value="">Todos los estados</option>
                {Object.entries(statuses).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button className="filter-button">Filtrar</button>
          </form>
          {orders.length ? (
            <div className="table-scroll">
              <table aria-label="Ordenes de trabajo">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Vehiculo</th>
                    <th>Motivo</th>
                    <th>Estado</th>
                    <th>Progreso</th>
                    <th>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="order-number">{order.number}</td>
                      <td>{order.vehicle}</td>
                      <td>{order.service}</td>
                      <td>
                        <StatusTag status={order.status} />
                      </td>
                      <td>{order.progress}%</td>
                      <td>
                        <Link
                          className="row-button"
                          aria-label={"Ver orden " + order.number}
                          href={"/gestion/ordenes?detalle=" + order.id}
                        >
                          <ChevronRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="directory-empty">Sin ordenes para mostrar.</div>
          )}
        </section>
      )}
      {current && (
        <OrderDrawer
          key={current.id}
          order={current}
          diagnosis={info.data?.diagnosis ?? null}
          notes={info.data?.notes ?? null}
          history={history.data ?? []}
          office={office}
          lines={lines.data ?? []}
          services={services.data ?? []}
          closeHref={
            board ? "/gestion/ordenes?vista=tablero" : "/gestion/ordenes"
          }
          parts={
            <OrderParts
              orderId={current.id}
              editable={
                profile.role === "admin" &&
                ["received", "diagnosis", "approval"].includes(current.status)
              }
              consuming={
                profile.role === "admin" && current.status === "repair"
              }
              parts={availableParts.data ?? []}
              lines={(partLines.data ?? []).map(
                ({ inventory_movements, ...line }) => ({
                  ...line,
                  consumed: Array.isArray(inventory_movements)
                    ? inventory_movements.length > 0
                    : Boolean(inventory_movements),
                }),
              )}
            />
          }
        />
      )}
      {creating && (
        <OpenOrderDrawer
          requestId={crypto.randomUUID()}
          vehicles={(vehicles.data ?? []).map((v) => ({
            id: v.id,
            name: v.make + " " + v.model + " · " + v.plate,
          }))}
          mechanics={(mechanics.data ?? []).map((m) => ({
            id: m.id,
            name: m.full_name,
          }))}
        />
      )}
    </main>
  );
}

import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";
import { money, statuses } from "@/modules/dashboard/data";
import { catalogs, type CatalogName } from "./catalog";

type Db = SupabaseClient<Database>;
type Table = Database["public"]["Tables"];
type Row =
  | Table["customers"]["Row"]
  | Table["vehicles"]["Row"]
  | Table["mechanics"]["Row"]
  | Table["services"]["Row"]
  | Table["parts"]["Row"]
  | Table["suppliers"]["Row"];
export const pageSize = 10;
export const uuid = z.uuid();

export function label(row: Row) {
  if ("plate" in row) return row.make + " " + row.model;
  if ("full_name" in row) return row.full_name;
  return row.name;
}

export function visibleFields(row: Row) {
  if ("sku" in row) return [row.sku, row.category, String(row.stock)];
  if ("tax_id" in row)
    return [row.tax_id ?? "—", row.contact ?? "—", row.phone ?? "—"];
  if ("plate" in row)
    return [
      row.plate,
      String(row.model_year),
      row.mileage.toLocaleString("es-HN") + " km",
    ];
  if ("specialty" in row)
    return [row.specialty, row.phone, row.available ? "Disponible" : "Ocupado"];
  if ("full_name" in row)
    return [row.document || "—", row.phone, row.email || "—"];
  return [row.category, money(row.base_price), row.duration_minutes + " min"];
}

export const headings = {
  propietarios: ["Documento", "Telefono", "Correo"],
  vehiculos: ["Placa", "Año", "Odometro"],
  mecanicos: ["Especialidad", "Telefono", "Disponibilidad"],
  servicios: ["Categoria", "Precio base", "Duracion"],
  repuestos: ["SKU", "Categoria", "Existencias"],
  proveedores: ["Identificacion fiscal", "Contacto", "Telefono"],
};

export type CatalogParams = {
  q?: string;
  estado?: string;
  categoria?: string;
  disponibilidad?: string;
  pagina?: string;
  detalle?: string;
  editar?: string;
  nuevo?: string;
  confirmar?: string;
};

function searchText(value = "") {
  return value
    .trim()
    .slice(0, 75)
    .replace(/[^\p{L}\p{N}@+.\s-]/gu, " ")
    .trim();
}

export async function listRecords(
  db: Db,
  name: CatalogName,
  params: CatalogParams,
) {
  const catalog = catalogs[name];
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(params.pagina ?? "1", 10) || 1),
  );
  const q = searchText(params.q);
  let query =
    name === "servicios" && params.categoria
      ? db
          .from("services")
          .select("*", { count: "exact" })
          .eq("category", params.categoria.slice(0, 100))
      : name === "mecanicos" &&
          ["disponible", "ocupado"].includes(params.disponibilidad ?? "")
        ? db
            .from("mechanics")
            .select("*", { count: "exact" })
            .eq("available", params.disponibilidad === "disponible")
        : db.from(catalog.table).select("*", { count: "exact" });

  if (!params.estado || params.estado === "activos")
    query = query.eq("active", true);
  if (params.estado === "archivados") query = query.eq("active", false);
  if (q) {
    const filters = catalog.search.map(
      (field) => field + '.ilike."*' + q + '*"',
    );
    if (name === "vehiculos") {
      const owners = await db
        .from("customers")
        .select("id")
        .ilike("full_name", "%" + q + "%")
        .limit(100);
      if (owners.error)
        throw new Error("No se pudo comprobar la busqueda por propietario");
      if (owners.data.length)
        filters.push(
          "customer_id.in.(" + owners.data.map(({ id }) => id).join(",") + ")",
        );
      const plate = q.replace(/[\s-]+/g, "");
      if (plate && plate !== q) filters.push('plate.ilike."*' + plate + '*"');
    }
    query = query.or(filters.join(","));
  }
  const { data, count, error } = await query
    .order(catalog.sort)
    .order("id")
    .range((page - 1) * pageSize, page * pageSize - 1);
  if (error) throw new Error("No se pudo consultar el catalogo");
  return { rows: (data ?? []) as Row[], page, total: count ?? 0 };
}

export async function readRecord(db: Db, name: CatalogName, id?: string) {
  if (!uuid.safeParse(id).success || !id) return null;
  const result = await db
    .from(catalogs[name].table)
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (result.error) throw new Error("No se pudo consultar el registro");
  return result.data as Row | null;
}

export async function ownersForForm(db: Db, current?: string) {
  const owners: { id: string; full_name: string; active: boolean }[] = [];
  for (let start = 0; ; start += 250) {
    const result = await db
      .from("customers")
      .select("id,full_name,active")
      .or(current ? "active.eq.true,id.eq." + current : "active.eq.true")
      .order("full_name")
      .order("id")
      .range(start, start + 249);
    if (result.error) throw new Error("No se pudo consultar los propietarios");
    owners.push(...result.data);
    if (result.data.length < 250) return owners;
  }
}

export async function categoriesForFilter(db: Db) {
  const categories = new Set<string>();
  for (let start = 0; ; start += 250) {
    const result = await db
      .from("services")
      .select("category")
      .order("category")
      .order("id")
      .range(start, start + 249);
    if (result.error) throw new Error("No se pudo consultar las categorias");
    result.data.forEach(({ category }) => categories.add(category));
    if (result.data.length < 250) return [...categories];
  }
}

type DetailItem = { label: string; note: string; href?: string };
type DetailGroup = { title: string; empty: string; items: DetailItem[] };
export type Relations = { groups: DetailGroup[]; photos: { id: string }[] };
const date = (value: string) =>
  new Intl.DateTimeFormat("es-HN", {
    dateStyle: "medium",
    timeZone: "America/Tegucigalpa",
  }).format(new Date(value));

export async function relations(
  db: Db,
  name: CatalogName,
  row: Row,
): Promise<Relations> {
  if (name === "propietarios") {
    const { data, error } = await db
      .from("vehicles")
      .select("id,make,model,plate")
      .eq("customer_id", row.id)
      .order("make");
    if (error) throw new Error("No se pudo consultar los vehiculos asociados");
    return {
      photos: [],
      groups: [
        {
          title: "Vehiculos asociados",
          empty: "Este propietario aun no tiene vehiculos.",
          items: data.map((v) => ({
            label: v.make + " " + v.model,
            note: v.plate,
            href: "/gestion/vehiculos?detalle=" + v.id,
          })),
        },
      ],
    };
  }
  if ("plate" in row) {
    const [owner, history, mileage, photos] = await Promise.all([
      db
        .from("customers")
        .select("id,full_name,phone")
        .eq("id", row.customer_id)
        .maybeSingle(),
      db
        .from("work_orders")
        .select("order_number,reason,status,received_at")
        .eq("vehicle_id", row.id)
        .order("received_at", { ascending: false })
        .limit(25),
      db
        .from("vehicle_mileage")
        .select("mileage,recorded_at")
        .eq("vehicle_id", row.id)
        .order("recorded_at", { ascending: false })
        .limit(25),
      db
        .from("vehicle_photos")
        .select("id")
        .eq("vehicle_id", row.id)
        .order("created_at", { ascending: false })
        .limit(24),
    ]);
    if (owner.error || history.error || mileage.error || photos.error)
      throw new Error("No se pudo consultar el historial del vehiculo");
    return {
      photos: photos.data,
      groups: [
        ...(owner.data
          ? [
              {
                title: "Propietario asociado",
                empty: "",
                items: [
                  {
                    label: owner.data.full_name,
                    note: owner.data.phone,
                    href: "/gestion/propietarios?detalle=" + owner.data.id,
                  },
                ],
              },
            ]
          : []),
        {
          title: "Historial de mantenimiento",
          empty: "Sin ordenes de mantenimiento.",
          items: history.data.map((order) => ({
            label: "OT-" + order.order_number + " · " + order.reason,
            note:
              date(order.received_at) + " · " + statuses[order.status].label,
          })),
        },
        {
          title: "Historial del odometro",
          empty: "Sin lecturas registradas.",
          items: mileage.data.map((entry) => ({
            label: entry.mileage.toLocaleString("es-HN") + " km",
            note: date(entry.recorded_at),
          })),
        },
      ],
    };
  }
  if ("sku" in row) {
    const [supplier, moves] = await Promise.all([
      row.supplier_id
        ? db
            .from("suppliers")
            .select("id,name")
            .eq("id", row.supplier_id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      db
        .from("inventory_movements")
        .select("kind,quantity_delta,created_at,notes")
        .eq("part_id", row.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (supplier.error || moves.error)
      throw new Error("No se pudo consultar el historial de inventario");
    const kinds = {
      entry: "Entrada",
      exit: "Salida",
      adjustment: "Ajuste",
      consumption: "Consumo en orden",
    };
    return {
      photos: [],
      groups: [
        ...(supplier.data
          ? [
              {
                title: "Proveedor",
                empty: "",
                items: [
                  {
                    label: supplier.data.name,
                    note: String(row.stock) + " disponibles",
                    href: "/gestion/proveedores?detalle=" + supplier.data.id,
                  },
                ],
              },
            ]
          : []),
        {
          title: "Movimientos de inventario",
          empty: "Sin movimientos registrados.",
          items: moves.data.map((entry) => ({
            label:
              kinds[entry.kind] +
              " · " +
              (entry.quantity_delta > 0 ? "+" : "") +
              entry.quantity_delta,
            note:
              date(entry.created_at) + (entry.notes ? " · " + entry.notes : ""),
          })),
        },
      ],
    };
  }
  if ("tax_id" in row) {
    const { data, error } = await db
      .from("parts")
      .select("id,name,sku")
      .eq("supplier_id", row.id)
      .order("name")
      .limit(100);
    if (error)
      throw new Error("No se pudieron consultar los repuestos del proveedor");
    return {
      photos: [],
      groups: [
        {
          title: "Repuestos asociados",
          empty: "Sin repuestos asociados.",
          items: data.map((part) => ({
            label: part.name,
            note: part.sku,
            href: "/gestion/repuestos?detalle=" + part.id,
          })),
        },
      ],
    };
  }
  if ("specialty" in row) {
    const { data, error } = await db
      .from("work_order_mechanics")
      .select("assigned_at,work_orders(order_number,reason,status)")
      .eq("mechanic_id", row.id)
      .order("assigned_at", { ascending: false })
      .limit(25);
    if (error) throw new Error("No se pudo consultar los trabajos asignados");
    return {
      photos: [],
      groups: [
        {
          title: "Trabajos asignados",
          empty: "Sin trabajos asignados.",
          items: data.flatMap(({ work_orders: order }) =>
            order
              ? [
                  {
                    label: "OT-" + order.order_number + " · " + order.reason,
                    note: statuses[order.status].label,
                  },
                ]
              : [],
          ),
        },
      ],
    };
  }
  return { photos: [], groups: [] };
}

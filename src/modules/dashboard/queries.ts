import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import {
  periods,
  timeZone,
  type DashboardData,
  type Order,
  type Period,
  type Status,
} from "./data";

export type Db = SupabaseClient<Database>;
const activeStatuses: Status[] = [
  "received",
  "diagnosis",
  "approval",
  "approved",
  "repair",
];
const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const local = (date: Date) => dateKey(date) + "T00:00:00-06:00";
const dateLabel = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-HN", { ...options, timeZone: "UTC" }).format(
    date,
  );
const shift = (date: Date, days: number) =>
  new Date(date.getTime() + days * 86400000);

function range(period: Period, today: Date) {
  const y = today.getUTCFullYear(),
    m = today.getUTCMonth();
  const start =
    period === "year"
      ? new Date(Date.UTC(y, 0, 1))
      : period === "month"
        ? new Date(Date.UTC(y, m, 1))
        : period === "week"
          ? shift(today, -((today.getUTCDay() + 6) % 7))
          : today;
  const previous =
    period === "year"
      ? new Date(Date.UTC(y - 1, 0, 1))
      : period === "month"
        ? new Date(Date.UTC(y, m - 1, 1))
        : shift(start, period === "week" ? -7 : -1);
  return { start, previous, end: shift(today, 1) };
}

export function parsePeriod(value?: string): Period {
  return value && Object.hasOwn(periods, value) ? (value as Period) : "month";
}

export async function recentOrders(
  db: Db,
  limit: number,
  id?: string,
  status?: Status,
) {
  let query = db
    .from("work_orders")
    .select(
      "id,order_number,status,progress,reason,vehicles(make,model,plate,customers(full_name)),work_order_mechanics(mechanics(full_name))",
    );
  if (id) query = query.eq("id", id);
  if (status) query = query.eq("status", status);
  const result = await query
    .order("received_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (result.error) throw new Error("No se pudieron consultar las ordenes");
  return result.data.map((entry): Order => ({
    id: entry.id,
    number: "OT-" + entry.order_number,
    status: entry.status,
    progress: entry.progress,
    vehicle: entry.vehicles
      ? entry.vehicles.make + " " + entry.vehicles.model
      : "Vehiculo",
    plate: entry.vehicles?.plate ?? "—",
    customer: entry.vehicles?.customers?.full_name ?? null,
    service: entry.reason,
    mechanic:
      entry.work_order_mechanics
        ?.flatMap((assignment) => assignment.mechanics?.full_name ?? [])
        .join(", ") || null,
  }));
}

export async function dashboardData(
  db: Db,
  period: Period,
  finance: boolean,
): Promise<DashboardData> {
  const now = new Date();
  const todayKey = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const today = new Date(todayKey + "T00:00:00Z");
  const { start, previous, end } = range(period, today);
  const bucket = period === "year" ? "month" : "day";
  const complete = (from: Date, to: Date) =>
    db
      .from("work_orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["ready", "done"])
      .gte("completed_at", local(from))
      .lt("completed_at", local(to));
  const [work, receipts, done, previousDone, alerts, appointments, orders] =
    await Promise.all([
      db.rpc("dashboard_workload"),
      finance
        ? db.rpc("dashboard_finance", {
            range_start: dateKey(previous),
            range_end: dateKey(end),
            bucket,
          })
        : Promise.resolve({ data: [], error: null }),
      complete(start, end),
      complete(previous, start),
      finance
        ? db.rpc("dashboard_alerts")
        : Promise.resolve({ data: [], error: null }),
      db
        .from("appointments")
        .select(
          "id,starts_at,services(name),vehicles(make,model,customers(full_name))",
        )
        .in("status", ["scheduled", "confirmed"])
        .gte("starts_at", now.toISOString())
        .order("starts_at")
        .limit(3),
      recentOrders(db, 4),
    ]);

  if (
    work.error ||
    receipts.error ||
    done.error ||
    previousDone.error ||
    alerts.error ||
    appointments.error
  ) {
    throw new Error("No se pudieron cargar los indicadores del taller");
  }

  const result = receipts.data ?? [];
  const income = result.filter((entry) => entry.bucket_date >= dateKey(start));
  const previousIncome = result
    .filter((entry) => entry.bucket_date < dateKey(start))
    .reduce((total, entry) => total + Number(entry.income), 0);
  const points = [];
  let cursor = start;
  while (cursor < end) {
    const next =
      period === "year"
        ? new Date(
            Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
          )
        : shift(cursor, period === "month" ? 4 : 1);
    const entries = income.filter(
      (entry) =>
        entry.bucket_date >= dateKey(cursor) &&
        entry.bucket_date < dateKey(next),
    );
    points.push({
      label: dateLabel(
        cursor,
        period === "year"
          ? { month: "short" }
          : { day: "numeric", month: "short" },
      ),
      ingresos: entries.reduce(
        (total, entry) => total + Number(entry.income),
        0,
      ),
      costos: entries.reduce((total, entry) => total + Number(entry.cost), 0),
    });
    cursor = next;
  }

  const ordered = work.data ?? [];
  const statusCounts = Object.fromEntries(
    ordered
      .filter((entry) => entry.status)
      .map((entry) => [entry.status, Number(entry.order_count)]),
  );
  return {
    period,
    date: dateLabel(today, {
      weekday: "long",
      dateStyle: undefined,
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    vehicles: Number(ordered.find((entry) => !entry.status)?.vehicles ?? 0),
    active: activeStatuses.reduce(
      (total, status) => total + (statusCounts[status] ?? 0),
      0,
    ),
    completed: done.count ?? 0,
    previousCompleted: previousDone.count ?? 0,
    previousIncome,
    summary: {
      points,
      sum: income.reduce((total, entry) => total + Number(entry.income), 0),
    },
    statusCounts,
    orders,
    appointments: (appointments.data ?? []).map((entry, index) => ({
      id: entry.id,
      startsAt: entry.starts_at,
      title: entry.services?.name ?? "Cita agendada",
      vehicle: entry.vehicles
        ? entry.vehicles.make + " " + entry.vehicles.model
        : "Vehiculo",
      person: entry.vehicles?.customers?.full_name ?? "",
      tone: ["purple", "blue", "green"][index],
    })),
    stock: Number(alerts.data?.[0]?.low_stock ?? 0),
    balance: Number(alerts.data?.[0]?.pending_balance ?? 0),
  };
}

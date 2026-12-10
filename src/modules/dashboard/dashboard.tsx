"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  ChevronDown,
  CircleCheck,
  ClipboardList,
  Package,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { Drawer } from "@/components/admin-shell";
import { RevenueChart, StatusChart } from "./charts";
import { Agenda, OrdersTable, StatusTag } from "./panels";
import {
  money,
  periods,
  timeZone,
  type Appointment,
  type DashboardData,
  type Order,
} from "./data";

const metricLabels = [
  { label: "Vehiculos en taller", icon: CarFront, tone: "violet" },
  { label: "Ordenes activas", icon: ClipboardList, tone: "indigo" },
  { label: "Reparaciones completadas", icon: CircleCheck, tone: "green" },
  { label: "Ingresos del periodo", icon: Wallet, tone: "amber" },
] as const;

export function Dashboard({
  data,
  office,
  finance,
}: {
  data: DashboardData;
  office: boolean;
  finance: boolean;
}) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const values = [data.vehicles, data.active, data.completed, data.summary.sum];
  const previous = [null, null, data.previousCompleted, data.previousIncome];

  return (
    <main className="content" id="content">
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Resumen general de la operacion de tu taller.</p>
        </div>
        <div className="page-actions">
          <label className="period-control">
            <CalendarDays size={16} />
            <select
              aria-label="Periodo del dashboard"
              value={data.period}
              onChange={(event) =>
                router.push("/?periodo=" + event.target.value)
              }
            >
              {Object.entries(periods).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          {office && (
            <Link className="primary-button" href="/gestion/ordenes?nuevo=1">
              <Plus size={18} />
              Nueva orden
            </Link>
          )}
        </div>
      </div>
      <div className="summary-label">
        <h2>Resumen del taller</h2>
        <span>
          <CalendarDays size={14} />
          {data.date}
        </span>
      </div>
      <div className="metrics">
        {metricLabels
          .slice(0, finance ? 4 : 3)
          .map(({ label, icon: Icon, tone }, index) => {
            const prior = previous[index];
            const trend = prior
              ? ((values[index] - prior) / prior) * 100
              : null;
            const negative = trend !== null && trend < 0;
            const Trend = negative ? ArrowDownRight : ArrowUpRight;
            return (
              <section className="panel metric" key={label}>
                <div className="metric-top">
                  <span className={"metric-icon " + tone}>
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                  <span>{label}</span>
                </div>
                <strong
                  className="metric-value"
                  data-testid={index === 3 ? "income" : undefined}
                >
                  {index === 3 ? money(values[index]) : values[index]}
                </strong>
                <div className="metric-bottom">
                  {trend !== null ? (
                    <>
                      <span className={negative ? "trend negative" : "trend"}>
                        <Trend size={13} />
                        {new Intl.NumberFormat("es-HN", {
                          maximumFractionDigits: 1,
                          signDisplay: "exceptZero",
                        }).format(trend)}
                        %
                      </span>
                      <span>{periods[data.period].compare}</span>
                    </>
                  ) : (
                    <span>
                      {index < 2 ? "Estado actual" : "Sin datos comparables"}
                    </span>
                  )}
                </div>
              </section>
            );
          })}
      </div>
      <div className="dashboard-grid">
        {finance && <RevenueChart summary={data.summary} />}
        <StatusChart
          counts={data.statusCounts}
          onSelect={(status) =>
            router.push("/gestion/ordenes?estado=" + status)
          }
        />
        <OrdersTable
          rows={data.orders}
          onOrder={setOrder}
          onAll={() => router.push("/gestion/ordenes")}
        />
        <Agenda
          appointments={data.appointments}
          onAll={() => router.push("/gestion/agenda")}
          onAppointment={setAppointment}
        />
      </div>
      {finance && (
        <div className="action-summary">
          <Link className="panel overview-action" href="/gestion/inventario">
            <span className="metric-icon amber">
              <Package size={18} />
            </span>
            <span>
              <strong>Existencias bajas</strong>
              <small>{data.stock} repuestos requieren atencion</small>
            </span>
            <ArrowRight size={17} />
          </Link>
          <Link className="panel overview-action" href="/gestion/facturacion">
            <span className="metric-icon violet">
              <ReceiptText size={18} />
            </span>
            <span>
              <strong>Pagos pendientes</strong>
              <small>{money(data.balance)} por cobrar</small>
            </span>
            <ArrowRight size={17} />
          </Link>
        </div>
      )}
      {order && (
        <Drawer
          title={order.number}
          description="Detalle de la orden de trabajo"
          onClose={() => setOrder(null)}
        >
          <div className="detail-banner">
            <span className="metric-icon violet">
              <CarFront size={20} />
            </span>
            <div>
              <strong>{order.vehicle}</strong>
              <small>{order.plate}</small>
            </div>
            <StatusTag status={order.status} />
          </div>
          <dl className="detail-fields">
            {order.customer && (
              <div>
                <dt>Propietario</dt>
                <dd>{order.customer}</dd>
              </div>
            )}
            <div>
              <dt>Motivo de ingreso</dt>
              <dd>{order.service}</dd>
            </div>
            <div>
              <dt>Mecanico asignado</dt>
              <dd>{order.mechanic ?? "Por asignar"}</dd>
            </div>
            <div>
              <dt>Progreso</dt>
              <dd>{order.progress}%</dd>
            </div>
          </dl>
          <progress
            value={order.progress}
            max={100}
            aria-label="Progreso de reparacion"
          />
          <Link
            className="text-button"
            href={"/gestion/ordenes?detalle=" + order.id}
          >
            Abrir orden <ArrowRight size={15} />
          </Link>
        </Drawer>
      )}
      {appointment && (
        <Drawer
          title={appointment.title}
          description="Cita del taller"
          onClose={() => setAppointment(null)}
        >
          <dl className="detail-fields">
            <div>
              <dt>Fecha y hora</dt>
              <dd>
                {new Intl.DateTimeFormat("es-HN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone,
                }).format(new Date(appointment.startsAt))}
              </dd>
            </div>
            <div>
              <dt>Vehiculo</dt>
              <dd>{appointment.vehicle}</dd>
            </div>
            {appointment.person && (
              <div>
                <dt>Propietario</dt>
                <dd>{appointment.person}</dd>
              </div>
            )}
          </dl>
        </Drawer>
      )}
    </main>
  );
}

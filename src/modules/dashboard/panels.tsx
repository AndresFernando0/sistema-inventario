"use client";

import { ArrowRight, CalendarDays, CarFront, ChevronRight } from "lucide-react";
import { statuses, timeZone, type Appointment, type Order } from "./data";

export function StatusTag({ status }: { status: Order["status"] }) {
  return (
    <span className={"status-tag " + status}>
      <i />
      {statuses[status].label}
    </span>
  );
}

export function OrdersTable({
  rows,
  onOrder,
  onAll,
}: {
  rows: Order[];
  onOrder: (order: Order) => void;
  onAll?: () => void;
}) {
  return (
    <section className="panel orders-panel" aria-labelledby="orders-heading">
      {onAll && (
        <div className="panel-head">
          <div>
            <h2 id="orders-heading">Ordenes recientes</h2>
            <p>Seguimiento de los ultimos trabajos del taller</p>
          </div>
          <button className="text-button" onClick={onAll}>
            Ver todas <ArrowRight size={15} />
          </button>
        </div>
      )}
      <div className="recent-orders">
        <table aria-label="Ordenes de trabajo">
          <thead>
            <tr>
              <th scope="col">Orden</th>
              <th scope="col">Vehiculo</th>
              <th scope="col">Servicio</th>
              <th scope="col">Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((order) => (
              <tr key={order.id}>
                <td>
                  <button
                    type="button"
                    className="recent-order-link order-number"
                    aria-label={"Ver orden " + order.number}
                    onClick={() => onOrder(order)}
                  >
                    #{order.number}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className="recent-order-link vehicle-cell"
                    aria-label={order.vehicle + ", ver orden " + order.number}
                    onClick={() => onOrder(order)}
                  >
                    <span className="vehicle-icon" aria-hidden="true">
                      <CarFront size={14} />
                    </span>
                    <span>
                      <strong>{order.vehicle}</strong>
                      <small>{order.plate}</small>
                    </span>
                  </button>
                </td>
                <td>{order.service}</td>
                <td>
                  <StatusTag status={order.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No hay ordenes para mostrar.</p>}
      </div>
    </section>
  );
}

export function Agenda({
  onAll,
  onAppointment,
  appointments,
}: {
  onAll?: () => void;
  appointments: Appointment[];
  onAppointment: (entry: Appointment) => void;
}) {
  return (
    <section className="panel agenda" aria-label="Proximas citas">
      {onAll && (
        <div className="panel-head">
          <div>
            <h2>Proximas citas</h2>
            <p>Agenda del taller</p>
          </div>
          <div className="agenda-icon">
            <CalendarDays size={17} />
          </div>
        </div>
      )}
      <div className="agenda-list">
        {!appointments.length && <p className="empty">Sin citas proximas.</p>}
        {appointments.map((entry) => (
          <button
            className="appointment"
            key={entry.id}
            onClick={() => onAppointment(entry)}
          >
            <div className="time">
              <strong>
                {new Intl.DateTimeFormat("es-HN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hourCycle: "h23",
                  timeZone,
                }).format(new Date(entry.startsAt))}
              </strong>
              <small>
                {new Intl.DateTimeFormat("es-HN", {
                  weekday: "short",
                  day: "numeric",
                  timeZone,
                }).format(new Date(entry.startsAt))}
              </small>
            </div>
            <div className={"appointment-content " + entry.tone}>
              <strong>{entry.title}</strong>
              <small>
                {entry.vehicle}
                {entry.person && " · " + entry.person}
              </small>
            </div>
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
      {onAll && (
        <button className="text-button agenda-link" onClick={onAll}>
          Ver agenda <ArrowRight size={15} />
        </button>
      )}
    </section>
  );
}

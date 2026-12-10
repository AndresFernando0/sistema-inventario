import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { statuses, type Order, type Status } from "@/modules/dashboard/data";

export function Kanban({ orders }: { orders: Order[] }) {
  return (
    <section className="work-board" aria-label="Tablero de ordenes">
      {(Object.keys(statuses) as Status[]).map((status) => {
        const section = orders.filter((order) => order.status === status);
        return (
          <section className="work-lane" key={status}>
            <h2>
              <span style={{ background: statuses[status].color }} />
              {statuses[status].label}
              <small>{section.length}</small>
            </h2>
            {section.map((order) => (
              <Link
                className="panel work-card"
                href={"/gestion/ordenes?vista=tablero&detalle=" + order.id}
                key={order.id}
              >
                <span className="order-number">{order.number}</span>
                <strong>{order.vehicle}</strong>
                <small>{order.service}</small>
                <span className="work-card-foot">
                  {order.progress}% <ChevronRight size={15} />
                </span>
              </Link>
            ))}
            {!section.length && <p>Sin ordenes</p>}
          </section>
        );
      })}
    </section>
  );
}

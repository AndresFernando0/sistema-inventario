import Link from "next/link";
import type { ReactNode } from "react";
import { money, timeZone } from "./data";

const dateTime = new Intl.DateTimeFormat("es-HN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone,
});
export const formatAppointment = (value: string) =>
  dateTime.format(new Date(value));

export function WorkspaceTable({
  title,
  caption,
  headings,
  rows,
  actions,
}: {
  title: string;
  caption: string;
  headings: string[];
  rows: { id: string; cells: ReactNode[] }[];
  actions?: ReactNode;
}) {
  return (
    <main className="content">
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>{caption}</p>
        </div>
        {actions}
      </div>
      <section className="panel directory-panel">
        {rows.length ? (
          <div className="table-scroll">
            <table aria-label={title}>
              <thead>
                <tr>
                  {headings.map((head) => (
                    <th key={head} scope="col">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    {row.cells.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="directory-empty">Sin registros para mostrar.</div>
        )}
      </section>
    </main>
  );
}

export function moneyCell(amount: number) {
  return <strong className="record-name">{money(amount)}</strong>;
}

export function resultLink(path: string, title: string) {
  return (
    <Link className="text-button" href={path}>
      {title}
    </Link>
  );
}

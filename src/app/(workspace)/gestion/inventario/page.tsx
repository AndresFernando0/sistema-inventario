import { z } from "zod";
import { TransactionDrawer } from "@/modules/operations/transaction-drawer";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/supabase/session";
import {
  WorkspaceTable,
  moneyCell,
  resultLink,
} from "@/modules/dashboard/sections";

export default async function Inventory({
  searchParams,
}: {
  searchParams: Promise<{ movimiento?: string }>;
}) {
  const { db, profile } = await requireStaff();
  if (profile.role !== "admin") notFound();
  const { movimiento } = await searchParams;
  const result = await db
    .from("parts")
    .select(
      "id,sku,name,category,stock,minimum_stock,sale_price,suppliers(name)",
    )
    .eq("active", true)
    .order("name")
    .limit(100);
  if (result.error) throw new Error("No se pudo consultar el inventario");
  const selected = z.uuid().safeParse(movimiento).success
    ? result.data.find((entry) => entry.id === movimiento)
    : undefined;
  return (
    <>
      <WorkspaceTable
        title="Inventario"
        caption="Consulta existencias y repuestos por debajo de su minimo."
        actions={
          <div className="page-actions">
            {resultLink("/gestion/repuestos", "Catalogo de repuestos")}
            {resultLink("/gestion/proveedores", "Proveedores")}
          </div>
        }
        headings={[
          "SKU",
          "Repuesto",
          "Categoria",
          "Proveedor",
          "Existencias",
          "Minimo",
          "Precio de venta",
          "Acciones",
        ]}
        rows={result.data.map((entry) => ({
          id: entry.id,
          cells: [
            entry.sku,
            entry.name,
            entry.category,
            entry.suppliers?.name ?? "—",
            <span
              key="stock"
              className={
                "status-tag " +
                (entry.stock <= entry.minimum_stock ? "approval" : "ready")
              }
            >
              {entry.stock}
            </span>,
            entry.minimum_stock,
            moneyCell(entry.sale_price),
            resultLink(
              "/gestion/inventario?movimiento=" + entry.id,
              "Registrar movimiento",
            ),
          ],
        }))}
      />
      {selected && (
        <TransactionDrawer
          kind="movement"
          id={selected.id}
          requestId={crypto.randomUUID()}
          caption={selected.name + " · " + selected.sku}
        />
      )}
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  Search,
} from "lucide-react";
import { requireStaff } from "@/lib/supabase/session";
import {
  canEdit,
  canRead,
  catalogs,
  isCatalog,
} from "@/modules/directory/catalog";
import { CatalogDetail } from "@/modules/directory/detail";
import {
  categoriesForFilter,
  headings,
  label,
  listRecords,
  ownersForForm,
  pageSize,
  readRecord,
  relations,
  visibleFields,
  type CatalogParams,
} from "@/modules/directory/queries";

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ catalogo: string }>;
  searchParams: Promise<CatalogParams>;
}) {
  const { db, profile } = await requireStaff();
  const { catalogo } = await params;
  if (!isCatalog(catalogo) || !canRead(profile.role, catalogo)) notFound();

  const raw = await searchParams;
  const args = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => typeof value === "string"),
  ) as CatalogParams;
  const catalog = catalogs[catalogo];
  const pathname = "/gestion/" + catalogo;
  const writable = canEdit(profile.role, catalogo);
  const {
    q,
    estado,
    categoria,
    disponibilidad,
    pagina,
    detalle,
    editar,
    confirmar,
    nuevo,
  } = args;

  function href(extra: Record<string, string | undefined> = {}) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({
      q,
      estado,
      categoria,
      disponibilidad,
      pagina,
      ...extra,
    })) {
      if (value) search.set(key, value);
    }
    return search.size ? pathname + "?" + search.toString() : pathname;
  }

  const [{ rows, page, total }, record, categories] = await Promise.all([
    listRecords(db, catalogo, args),
    readRecord(db, catalogo, detalle),
    catalogo === "servicios" ? categoriesForFilter(db) : Promise.resolve([]),
  ]);
  const creating = writable && nuevo === "1" && !detalle;
  const edit = creating || (writable && !!record && editar === "1");
  const confirm = writable && !edit && confirmar === "1";
  const [owners, related] = await Promise.all([
    edit && catalogo === "vehiculos"
      ? ownersForForm(
          db,
          record && "customer_id" in record ? record.customer_id : undefined,
        )
      : edit && catalogo === "repuestos"
        ? db
            .from("suppliers")
            .select("id,name,active")
            .order("name")
            .limit(1000)
            .then((result) => {
              if (result.error)
                throw new Error("No se pudieron consultar los proveedores");
              return result.data.map(({ name, ...supplier }) => ({
                ...supplier,
                full_name: name,
              }));
            })
        : Promise.resolve([]),
    record && !edit && !confirm
      ? relations(db, catalogo, record)
      : Promise.resolve(undefined),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main className="content" id="content">
      <div className="page-heading catalog-heading">
        <div>
          <h1>{catalog.title}</h1>
          <p>{catalog.caption}</p>
        </div>
        {writable && (
          <Link
            className="primary-button"
            href={href({ nuevo: "1" })}
            scroll={false}
          >
            <Plus size={17} />
            Nuevo {catalog.single}
          </Link>
        )}
      </div>
      <section className="panel directory-panel catalog-table">
        <div className="panel-head">
          <div>
            <h2>Listado de {catalog.title.toLowerCase()}</h2>
            <p>
              {total} {total === 1 ? "registro" : "registros"}
            </p>
          </div>
        </div>
        <form className="directory-filters" action={pathname}>
          <label className="search-input">
            <Search size={16} />
            <input
              name="q"
              type="search"
              aria-label="Buscar registros"
              placeholder={"Buscar " + catalog.title.toLowerCase()}
              defaultValue={q}
              maxLength={75}
            />
          </label>
          <label>
            <span className="sr-only">Estado</span>
            <select name="estado" defaultValue={estado || "activos"}>
              <option value="activos">Activos</option>
              <option value="todos">Todos los estados</option>
              <option value="archivados">Archivados</option>
            </select>
          </label>
          {catalogo === "mecanicos" && (
            <label>
              <span className="sr-only">Disponibilidad</span>
              <select name="disponibilidad" defaultValue={disponibilidad ?? ""}>
                <option value="">Toda disponibilidad</option>
                <option value="disponible">Disponible</option>
                <option value="ocupado">Ocupado</option>
              </select>
            </label>
          )}
          {catalogo === "servicios" && (
            <label>
              <span className="sr-only">Categoria</span>
              <select name="categoria" defaultValue={categoria ?? ""}>
                <option value="">Todas las categorias</option>
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          )}
          <button className="filter-button">Filtrar</button>
          {(q || estado || categoria || disponibilidad) && (
            <Link className="text-button" href={pathname}>
              Limpiar
            </Link>
          )}
        </form>

        {rows.length ? (
          <div className="table-scroll">
            <table aria-label={catalog.title}>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  {headings[catalogo].map((heading) => (
                    <th key={heading} scope="col">
                      {heading}
                    </th>
                  ))}
                  <th scope="col">Estado</th>
                  <th scope="col">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link
                        className="record-name"
                        href={href({ detalle: row.id })}
                        scroll={false}
                      >
                        {label(row)}
                      </Link>
                    </td>
                    {visibleFields(row).map((value, index) => (
                      <td key={index}>{value}</td>
                    ))}
                    <td>
                      <span
                        className={
                          "status-tag " + (row.active ? "ready" : "done")
                        }
                      >
                        <i />
                        {row.active ? "Activo" : "Archivado"}
                      </span>
                    </td>
                    <td>
                      <Link
                        className="row-button"
                        aria-label={"Ver " + label(row)}
                        href={href({ detalle: row.id })}
                        scroll={false}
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
          <div className="directory-empty">
            <span className="metric-icon violet">
              <ClipboardList size={18} />
            </span>
            <strong>Sin registros para mostrar</strong>
            <p>Prueba otro filtro o agrega un registro si tienes permiso.</p>
          </div>
        )}
        <div className="directory-pagination">
          <span>
            Pagina {page} de {pages}
          </span>
          <div>
            {page > 1 && (
              <Link
                className="filter-button"
                aria-label="Pagina anterior"
                href={href({ pagina: String(page - 1) })}
              >
                <ChevronLeft size={15} />
                Anterior
              </Link>
            )}
            {page < pages && (
              <Link
                className="filter-button"
                aria-label="Pagina siguiente"
                href={href({ pagina: String(page + 1) })}
              >
                Siguiente
                <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </div>
      </section>
      {(detalle || creating) && (
        <CatalogDetail
          catalog={catalogo}
          row={record ?? undefined}
          title={
            creating
              ? "Nuevo " + catalog.single
              : record
                ? confirm
                  ? record.active
                    ? "Archivar " + catalog.single
                    : "Reactivar " + catalog.single
                  : label(record)
                : "Registro no disponible"
          }
          edit={edit}
          writable={writable}
          confirm={confirm}
          owners={owners}
          relations={related}
          links={{
            close: href(),
            current: href({ detalle }),
            edit: href({ detalle, editar: "1" }),
            confirm: href({ detalle, confirmar: "1" }),
          }}
        />
      )}
    </main>
  );
}

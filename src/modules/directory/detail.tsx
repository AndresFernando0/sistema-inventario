"use client";

import { useActionFeedback } from "@/components/feedback";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Plus } from "lucide-react";
import { useActionState, useEffect } from "react";
import { Drawer } from "@/components/admin-shell";
import {
  saveRecord,
  toggleRecord,
  uploadVehiclePhoto,
  type Mutation,
} from "./actions";
import { catalogs, type CatalogName, type Field } from "./catalog";
import type { Relations } from "./queries";

type Owner = { id: string; full_name: string; active: boolean };

function FieldSelect({ field, value }: { field: Field; value: string }) {
  const options = field.options ?? [];
  const normalized = value
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase();
  const selected =
    options.find((option) => option.toLowerCase() === normalized) ?? value;
  return (
    <select
      name={field.name}
      defaultValue={selected || (field.required ? options[0] : "")}
      required={field.required}
    >
      {!field.required && <option value="">Sin especificar</option>}
      {selected && !options.includes(selected) && (
        <option value={selected}>{selected}</option>
      )}
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

function Message({ state }: { state: Mutation }) {
  return state.error ? (
    <p role="alert">{state.error}</p>
  ) : state.success ? (
    <div className="form-notice" role="status">
      Cambios guardados.
    </div>
  ) : null;
}

function EditForm({
  catalog,
  record,
  owners,
  finished,
}: {
  catalog: CatalogName;
  record?: Record<string, unknown>;
  owners: Owner[];
  finished: (id: string) => void;
}) {
  const id = typeof record?.id === "string" ? record.id : null;
  const [state, submit, pending] = useActionState(
    saveRecord.bind(null, catalog, id),
    {},
  );
  useActionFeedback(state, id ? "Cambios guardados." : "Registro agregado.");

  useEffect(() => {
    if (state.success && state.id) finished(state.id);
  }, [state, finished]);

  return (
    <form className="order-form catalog-form" action={submit}>
      {catalogs[catalog].fields.map((field) => {
        const value = String(record?.[field.name] ?? "");
        return (
          <label
            key={field.name}
            className={
              field.type === "textarea" ||
              field.type === "owner" ||
              field.type === "supplier"
                ? "field-wide"
                : undefined
            }
          >
            {field.label}
            {field.type === "textarea" ? (
              <textarea
                name={field.name}
                defaultValue={value}
                maxLength={field.maxLength}
                rows={3}
              />
            ) : field.type === "owner" || field.type === "supplier" ? (
              <select
                name={field.name}
                defaultValue={value}
                required={field.type === "owner"}
              >
                <option value="">
                  {field.type === "owner"
                    ? "Selecciona un propietario"
                    : "Sin proveedor"}
                </option>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.full_name}
                    {owner.active ? "" : " (archivado)"}
                  </option>
                ))}
              </select>
            ) : field.type === "availability" ? (
              <select name={field.name} defaultValue={value || "true"} required>
                <option value="true">Disponible</option>
                <option value="false">Ocupado</option>
              </select>
            ) : field.type === "select" ? (
              <FieldSelect field={field} value={value} />
            ) : (
              <input
                name={field.name}
                type={field.type || "text"}
                defaultValue={value}
                maxLength={field.maxLength}
                min={field.min}
                max={field.max}
                step={field.step}
                required={field.required}
              />
            )}
          </label>
        );
      })}
      <div className="form-footer field-wide">
        <Message state={state} />
        <button className="primary-button" disabled={pending}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}

function ArchiveForm({
  catalog,
  id,
  active,
  cancel,
  finished,
}: {
  catalog: CatalogName;
  id: string;
  active: boolean;
  cancel: string;
  finished: (id: string) => void;
}) {
  const [state, submit, pending] = useActionState(
    toggleRecord.bind(null, catalog, id, !active),
    {},
  );
  useActionFeedback(state);
  useEffect(() => {
    if (state.success) finished(id);
  }, [state, id, finished]);
  return (
    <form className="order-form" action={submit}>
      <p className="confirm-copy">
        {active
          ? "El registro quedara marcado como archivado y conservara su historial."
          : "El registro volvera a estar disponible en las busquedas activas."}
      </p>
      <Message state={state} />
      <div className="form-footer">
        <Link className="text-button" href={cancel}>
          Cancelar
        </Link>
        <button className="primary-button" disabled={pending}>
          {pending
            ? "Guardando…"
            : active
              ? "Confirmar archivo"
              : "Confirmar reactivacion"}
        </button>
      </div>
    </form>
  );
}

function PhotoForm({ id }: { id: string }) {
  const [state, submit, pending] = useActionState(
    uploadVehiclePhoto.bind(null, id),
    {},
  );
  useActionFeedback(state, "Foto del vehiculo actualizada.");
  return (
    <form className="order-form photo-form" action={submit}>
      <label>
        Fotografia del vehiculo
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          required
        />
      </label>
      <Message state={state} />
      <button className="primary-button" disabled={pending}>
        <Camera size={16} />
        {pending ? "Subiendo…" : "Subir fotografia"}
      </button>
    </form>
  );
}

export function CatalogDetail({
  catalog,
  row,
  title,
  edit,
  confirm,
  writable,
  relations,
  owners,
  links,
}: {
  catalog: CatalogName;
  row?: Record<string, unknown>;
  title: string;
  edit: boolean;
  confirm: boolean;
  writable: boolean;
  relations?: Relations;
  owners: Owner[];
  links: { close: string; current: string; edit: string; confirm: string };
}) {
  const router = useRouter();
  const id = typeof row?.id === "string" ? row.id : "";
  const active = row?.active === true;
  const catalogInfo = catalogs[catalog];

  function finished(savedId: string) {
    const url = new URL(links.close, window.location.origin);
    url.searchParams.set("detalle", savedId);
    router.replace(url.pathname + url.search, { scroll: false });
  }

  return (
    <Drawer
      title={title}
      description={
        edit
          ? "Completa los datos del registro."
          : "Informacion registrada en el taller."
      }
      onClose={() => router.replace(links.close, { scroll: false })}
    >
      {edit && writable ? (
        <EditForm
          key={id || "new"}
          catalog={catalog}
          record={row}
          owners={owners}
          finished={finished}
        />
      ) : confirm && writable && id ? (
        <ArchiveForm
          catalog={catalog}
          id={id}
          active={active}
          cancel={links.current}
          finished={finished}
        />
      ) : row ? (
        <>
          <div className="catalog-detail-actions">
            <span className={"status-tag " + (active ? "ready" : "done")}>
              <i />
              {active ? "Activo" : "Archivado"}
            </span>
            {writable && (
              <div>
                <Link className="text-button" href={links.edit} scroll={false}>
                  Editar
                </Link>
                <Link
                  className="text-button"
                  href={links.confirm}
                  scroll={false}
                >
                  {active ? "Archivar" : "Reactivar"}
                </Link>
              </div>
            )}
          </div>
          <dl className="detail-fields">
            {catalogInfo.fields
              .filter(
                ({ type, name }) =>
                  type !== "owner" &&
                  type !== "supplier" &&
                  name !== "mileage_unit",
              )
              .map(({ name, label, type }) => (
                <div key={name}>
                  <dt>{label}</dt>
                  <dd>
                    {type === "availability"
                      ? row[name]
                        ? "Disponible"
                        : "Ocupado"
                      : name === "mileage" && typeof row[name] === "number"
                        ? row[name].toLocaleString("es-HN") + " km"
                        : String(row[name] ?? "—")}
                  </dd>
                </div>
              ))}
          </dl>
          {relations?.groups.map((group) => (
            <section className="record-section" key={group.title}>
              <h3>{group.title}</h3>
              {group.items.length ? (
                <div className="detail-list">
                  {group.items.map((item, index) => {
                    const entry = (
                      <div>
                        <strong>{item.label}</strong>
                        <small>{item.note}</small>
                      </div>
                    );
                    return item.href ? (
                      <Link key={index} className="list-item" href={item.href}>
                        {entry}
                      </Link>
                    ) : (
                      <div key={index} className="list-item">
                        {entry}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p>{group.empty}</p>
              )}
            </section>
          ))}
          {catalog === "vehiculos" && (
            <section className="record-section">
              <h3>Fotografias</h3>
              {relations?.photos.length ? (
                <div className="photo-grid">
                  {relations.photos.map((photo, index) => (
                    <Link
                      href={"/gestion/fotos/" + photo.id}
                      key={photo.id}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Image
                        unoptimized
                        src={"/gestion/fotos/" + photo.id}
                        width={220}
                        height={150}
                        alt={"Fotografia del vehiculo " + (index + 1)}
                      />
                    </Link>
                  ))}
                </div>
              ) : (
                <p>Este vehiculo aun no tiene fotografias.</p>
              )}
              {writable && <PhotoForm id={id} />}
            </section>
          )}
        </>
      ) : (
        <div className="empty">
          <Plus size={16} /> Registro no disponible.
        </div>
      )}
    </Drawer>
  );
}

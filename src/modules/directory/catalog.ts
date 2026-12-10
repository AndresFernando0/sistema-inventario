import type { Database } from "@/lib/supabase/database.types";

export type Role = Database["public"]["Enums"]["staff_role"];
export type CatalogName = keyof typeof catalogs;

export type Field = {
  name: string;
  label: string;
  type?:
    | "email"
    | "tel"
    | "number"
    | "date"
    | "textarea"
    | "owner"
    | "supplier"
    | "availability"
    | "select";
  options?: readonly string[];
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
};

type Catalog = {
  table:
    "customers" | "vehicles" | "mechanics" | "services" | "parts" | "suppliers";
  title: string;
  single: string;
  caption: string;
  search: string[];
  sort: string;
  fields: Field[];
};

const contacts: Field[] = [
  { name: "document", label: "Documento de identidad", maxLength: 35 },
  {
    name: "phone",
    label: "Telefono",
    type: "tel",
    required: true,
    maxLength: 35,
  },
  { name: "email", label: "Correo electronico", type: "email", maxLength: 254 },
];
const notes: Field = {
  name: "notes",
  label: "Observaciones",
  type: "textarea",
  maxLength: 2000,
};

export const catalogs = {
  propietarios: {
    table: "customers",
    title: "Propietarios",
    single: "propietario",
    caption:
      "Administra los datos de contacto y los vehiculos de tus clientes.",
    search: ["full_name", "document", "phone", "email"],
    sort: "full_name",
    fields: [
      {
        name: "full_name",
        label: "Nombre completo",
        required: true,
        maxLength: 120,
      },
      ...contacts,
      { name: "address", label: "Direccion", maxLength: 250 },
      notes,
    ],
  },
  vehiculos: {
    table: "vehicles",
    title: "Vehiculos",
    single: "vehiculo",
    caption:
      "Consulta propietarios, lecturas del odometro e historial de taller.",
    search: ["plate", "vin", "make", "model"],
    sort: "make",
    fields: [
      {
        name: "customer_id",
        label: "Propietario",
        type: "owner",
        required: true,
      },
      { name: "plate", label: "Placa", required: true, maxLength: 22 },
      { name: "vin", label: "VIN", maxLength: 17 },
      { name: "make", label: "Marca", required: true, maxLength: 60 },
      { name: "model", label: "Modelo", required: true, maxLength: 60 },
      {
        name: "model_year",
        label: "Año",
        type: "number",
        required: true,
        min: 1886,
        max: 2100,
      },
      { name: "color", label: "Color", maxLength: 60 },
      {
        name: "vehicle_type",
        label: "Tipo de vehiculo",
        type: "select",
        options: [
          "Pickup",
          "Camioneta",
          "Turismo",
          "SUV",
          "Sedan",
          "Hatchback",
          "Van",
          "Camion",
          "Motocicleta",
          "Otro",
        ],
      },
      { name: "fuel", label: "Combustible", maxLength: 60 },
      {
        name: "transmission",
        label: "Transmision",
        type: "select",
        options: ["Manual", "Automatica"],
      },
      {
        name: "mileage",
        label: "Lectura del odometro",
        type: "number",
        required: true,
        min: 0,
        max: 9999999,
      },
      {
        name: "mileage_unit",
        label: "Unidad del odometro",
        type: "select",
        options: ["Kilometros", "Millas"],
        required: true,
      },
      notes,
    ],
  },
  mecanicos: {
    table: "mechanics",
    title: "Mecanicos",
    single: "mecanico",
    caption: "Gestiona especialidades, disponibilidad y trabajos asignados.",
    search: ["full_name", "specialty", "document"],
    sort: "full_name",
    fields: [
      {
        name: "full_name",
        label: "Nombre completo",
        required: true,
        maxLength: 120,
      },
      ...contacts,
      {
        name: "specialty",
        label: "Especialidad",
        required: true,
        maxLength: 120,
      },
      {
        name: "hired_on",
        label: "Fecha de contratacion",
        type: "date",
        required: true,
      },
      {
        name: "available",
        label: "Disponibilidad",
        type: "availability",
        required: true,
      },
    ],
  },
  servicios: {
    table: "services",
    title: "Servicios",
    single: "servicio",
    caption:
      "Organiza los servicios, las tarifas base y las duraciones estimadas.",
    search: ["name", "category"],
    sort: "name",
    fields: [
      {
        name: "name",
        label: "Nombre del servicio",
        required: true,
        maxLength: 120,
      },
      { name: "category", label: "Categoria", required: true, maxLength: 100 },
      {
        name: "base_price",
        label: "Precio base (L)",
        type: "number",
        required: true,
        min: 0,
        max: 9999999999.99,
        step: 0.01,
      },
      {
        name: "duration_minutes",
        label: "Duracion (minutos)",
        type: "number",
        required: true,
        min: 1,
        max: 14400,
      },
      {
        name: "description",
        label: "Descripcion",
        type: "textarea",
        maxLength: 2000,
      },
    ],
  },
  repuestos: {
    table: "parts",
    title: "Repuestos",
    single: "repuesto",
    caption:
      "Administra el catalogo de repuestos y consulta su historial de existencias.",
    search: ["sku", "name", "category", "brand"],
    sort: "name",
    fields: [
      { name: "sku", label: "SKU", required: true, maxLength: 40 },
      {
        name: "name",
        label: "Nombre del repuesto",
        required: true,
        maxLength: 120,
      },
      { name: "category", label: "Categoria", required: true, maxLength: 100 },
      { name: "supplier_id", label: "Proveedor", type: "supplier" },
      { name: "brand", label: "Marca", maxLength: 60 },
      {
        name: "unit_cost",
        label: "Costo unitario (L)",
        type: "number",
        required: true,
        min: 0,
        max: 9999999999.99,
        step: 0.01,
      },
      {
        name: "sale_price",
        label: "Precio de venta (L)",
        type: "number",
        required: true,
        min: 0,
        max: 9999999999.99,
        step: 0.01,
      },
      {
        name: "minimum_stock",
        label: "Existencias minimas",
        type: "number",
        required: true,
        min: 0,
        max: 9999999,
      },
      { name: "location", label: "Ubicacion", maxLength: 120 },
      {
        name: "description",
        label: "Descripcion",
        type: "textarea",
        maxLength: 2000,
      },
    ],
  },
  proveedores: {
    table: "suppliers",
    title: "Proveedores",
    single: "proveedor",
    caption:
      "Consulta contactos de abastecimiento y los repuestos que suministran.",
    search: ["name", "tax_id", "contact", "phone"],
    sort: "name",
    fields: [
      {
        name: "name",
        label: "Nombre comercial",
        required: true,
        maxLength: 120,
      },
      { name: "tax_id", label: "Identificacion fiscal", maxLength: 35 },
      { name: "contact", label: "Persona de contacto", maxLength: 120 },
      { name: "phone", label: "Telefono", type: "tel", maxLength: 35 },
      {
        name: "email",
        label: "Correo electronico",
        type: "email",
        maxLength: 254,
      },
      { name: "address", label: "Direccion", maxLength: 250 },
      notes,
    ],
  },
} satisfies Record<string, Catalog>;

export function isCatalog(value: string): value is CatalogName {
  return Object.hasOwn(catalogs, value);
}

export function canRead(role: Role, catalog: CatalogName) {
  if (catalog === "repuestos" || catalog === "proveedores")
    return role === "admin";
  return catalog !== "propietarios" || role !== "mechanic";
}

export function canEdit(role: Role, catalog: CatalogName) {
  return (
    role === "admin" ||
    (role === "reception" &&
      (catalog === "propietarios" || catalog === "vehiculos"))
  );
}

export const roleLabel: Record<Role, string> = {
  admin: "Administrador",
  reception: "Recepcionista",
  mechanic: "Mecanico",
};

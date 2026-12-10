import { z } from "zod";

const required = (max: number, min = 2) => z.string().trim().min(min).max(max);
const optional = (max: number, min = 1) =>
  z.union([z.literal("").transform(() => null), required(max, min)]);
const contacts = {
  document: optional(35, 3).transform((value) => value?.toUpperCase() ?? null),
  phone: required(35, 7),
  email: z.union([z.literal("").transform(() => null), z.email().max(254)]),
};
const quantity = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));

const maximumOdometer = 9999999;

export const validations = {
  propietarios: z.object({
    full_name: required(120),
    ...contacts,
    address: optional(250),
    notes: optional(2000),
  }),
  vehiculos: z
    .object({
      customer_id: z.uuid(),
      plate: z
        .string()
        .trim()
        .toUpperCase()
        .transform((plate) => plate.replace(/[\s-]+/g, ""))
        .pipe(z.string().regex(/^[A-Z0-9]{3,15}$/)),
      vin: z.union([
        z.literal("").transform(() => null),
        z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-HJ-NPR-Z0-9]{17}$/),
      ]),
      make: required(60, 1),
      model: required(60, 1),
      model_year: quantity(1886, 2100),
      color: optional(60),
      vehicle_type: optional(60),
      fuel: optional(60),
      transmission: optional(60),
      mileage: quantity(0, maximumOdometer),
      mileage_unit: z.enum(["Kilometros", "Millas"]),
      notes: optional(2000),
    })
    .transform(({ mileage_unit, mileage, ...vehicle }) => ({
      ...vehicle,
      mileage:
        mileage_unit === "Millas" ? Math.round(mileage * 1.609344) : mileage,
    }))
    .refine(({ mileage }) => mileage <= maximumOdometer, { path: ["mileage"] }),
  mecanicos: z.object({
    full_name: required(120),
    ...contacts,
    specialty: required(120),
    hired_on: z.iso.date(),
    available: z.enum(["true", "false"]).transform((value) => value === "true"),
  }),
  servicios: z.object({
    name: required(120),
    category: required(100),
    description: optional(2000),
    base_price: z
      .string()
      .trim()
      .regex(/^\d{1,10}(\.\d{1,2})?$/)
      .transform(Number),
    duration_minutes: quantity(1, 14400),
  }),
  repuestos: z.object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9._-]{1,39}$/),
    name: required(120),
    category: required(100),
    description: optional(2000),
    brand: optional(60),
    supplier_id: z.union([z.uuid(), z.literal("").transform(() => null)]),
    unit_cost: z
      .string()
      .regex(/^\d{1,10}(\.\d{1,2})?$/)
      .transform(Number),
    sale_price: z
      .string()
      .regex(/^\d{1,10}(\.\d{1,2})?$/)
      .transform(Number),
    minimum_stock: quantity(0, 9999999),
    location: optional(120),
  }),
  proveedores: z.object({
    name: required(120),
    tax_id: optional(35, 3).transform((value) => value?.toUpperCase() ?? null),
    contact: optional(120),
    phone: optional(35, 7),
    email: contacts.email,
    address: optional(250),
    notes: optional(2000),
  }),
};

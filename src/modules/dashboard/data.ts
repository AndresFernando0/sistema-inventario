export const productName = "MotorFlow";
export const workshopName = "Taller Central";
export const timeZone = "America/Tegucigalpa";

export const statuses = {
  received: { label: "Recibido", color: "#A78BFA" },
  diagnosis: { label: "En diagnostico", color: "#818CF8" },
  approval: { label: "Por aprobar", color: "#F3B568" },
  approved: { label: "Aprobado", color: "#6366F1" },
  repair: { label: "En reparacion", color: "#7C3AED" },
  ready: { label: "Listo para entrega", color: "#34BD93" },
  done: { label: "Entregado", color: "#A1A1AA" },
  cancelled: { label: "Cancelado", color: "#F28796" },
} as const;
export type Status = keyof typeof statuses;

export type Order = {
  id: string;
  number: string;
  vehicle: string;
  plate: string;
  customer: string | null;
  service: string;
  mechanic: string | null;
  status: Status;
  progress: number;
};

export type Appointment = {
  id: string;
  startsAt: string;
  title: string;
  vehicle: string;
  person: string;
  tone: string;
};

export const periods = {
  day: { label: "Hoy", compare: "vs. ayer" },
  week: { label: "Esta semana", compare: "vs. semana anterior" },
  month: { label: "Este mes", compare: "vs. mes anterior" },
  year: { label: "Este año", compare: "vs. año anterior" },
} as const;
export type Period = keyof typeof periods;
export type ChartSummary = {
  points: { label: string; ingresos: number; costos: number }[];
  sum: number;
};
export type DashboardData = {
  period: Period;
  date: string;
  vehicles: number;
  active: number;
  completed: number;
  previousCompleted: number;
  previousIncome: number;
  summary: ChartSummary;
  statusCounts: Partial<Record<Status, number>>;
  orders: Order[];
  appointments: Appointment[];
  stock: number;
  balance: number;
};
export const money = (value: number) =>
  "L " +
  new Intl.NumberFormat("es-HN", { maximumFractionDigits: 2 }).format(value);

"use client";

import {
  CartesianGrid,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
} from "recharts";
import { money, statuses, type ChartSummary, type Status } from "./data";

export function RevenueChart({ summary }: { summary: ChartSummary }) {
  return (
    <section className="panel revenue" aria-labelledby="revenue-title">
      <div className="chart-head">
        <div>
          <h2 id="revenue-title">Ingresos y costos</h2>
          <p>Evolucion financiera del taller</p>
        </div>
        <div className="chart-legend">
          <span>
            <i />
            Ingresos
          </span>
          <span>
            <i />
            Costos
          </span>
        </div>
      </div>
      <div className="revenue-total">
        <strong>{money(summary.sum)}</strong>
        <span>Ingresos del periodo</span>
      </div>
      <div className="area-wrap">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 610, height: 174 }}
        >
          <AreaChart
            data={summary.points}
            margin={{ top: 8, left: 0, right: 10, bottom: 2 }}
          >
            <defs>
              <linearGradient id="income-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.23} />
                <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.025} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
            />
            <YAxis
              width={44}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              tickFormatter={(value) =>
                value < 1000
                  ? String(value)
                  : new Intl.NumberFormat("es-HN", {
                      maximumFractionDigits: 1,
                    }).format(value / 1000) + " mil"
              }
            />
            <Tooltip
              formatter={(value) => money(Number(value))}
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--line)",
                borderRadius: 9,
                fontSize: 12,
              }}
            />
            <Area
              type="monotone"
              name="Ingresos"
              dataKey="ingresos"
              stroke="#7C3AED"
              strokeWidth={2.6}
              fill="url(#income-fill)"
              isAnimationActive={false}
              activeDot={{ r: 5 }}
            />
            <Area
              type="monotone"
              name="Costos"
              dataKey="costos"
              stroke="#818CF8"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="none"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function StatusChart({
  onSelect,
  counts,
}: {
  counts: Partial<Record<Status, number>>;
  onSelect: (status: Status) => void;
}) {
  const chartData = (Object.keys(counts) as Status[])
    .filter((key) => Number(counts[key]) > 0)
    .map((key) => ({
      name: statuses[key].label,
      value: counts[key] ?? 0,
      fill: statuses[key].color,
      key,
    }));
  const orderTotal = chartData.reduce((sum, entry) => sum + entry.value, 0);
  return (
    <section className="panel status-chart" aria-labelledby="status-title">
      <div className="chart-head">
        <div>
          <h2 id="status-title">Ordenes por estado</h2>
          <p>Vehiculos actualmente en el taller</p>
        </div>
      </div>
      <div className="donut-wrap">
        <PieChart width={152} height={142}>
          <Pie
            data={chartData}
            dataKey="value"
            cx="50%"
            cy="50%"
            innerRadius={49}
            outerRadius={65}
            paddingAngle={4}
            cornerRadius={4}
            stroke="none"
            startAngle={90}
            endAngle={-270}
            isAnimationActive={false}
          />
        </PieChart>
        <div className="donut-label">
          <strong>{orderTotal}</strong>
          <span>{orderTotal ? "Total" : "Sin ordenes"}</span>
        </div>
      </div>
      <div className="status-legend">
        {chartData.map(({ key, name, value, fill }) => (
          <button key={name} onClick={() => onSelect(key)}>
            <i style={{ background: fill }} />
            <span>{name}</span>
            <strong>{value}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}

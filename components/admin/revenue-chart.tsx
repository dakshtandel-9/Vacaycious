"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import { ChartColumn, Table2 } from "lucide-react";
import { compactRupees, rupees } from "../../lib/admin-shared";

type Point = { key: string; label: string; revenuePaise: number; orders: number };

// One series, one hue. #7d4796 passes the dataviz checks on the card surface (lightness band, chroma
// floor, 3:1 contrast); the brand's darker aubergine reads as gray at bar size.
const BAR = "#7d4796";
const BAR_ACTIVE = "#9a63b2";
const AXIS_TEXT = "#857a85";

/** 0 and up to four steps of 1, 2, 2.5 or 5 × 10ⁿ rupees, so the axis reads ₹0 / ₹1K / ₹2K. */
function cleanTicks(maxRupees: number) {
  if (maxRupees <= 0) return [0];
  const rough = maxRupees / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((multiple) => multiple * magnitude).find((candidate) => candidate >= rough) ?? rough;
  return Array.from({ length: Math.ceil(maxRupees / step) + 1 }, (_, i) => i * step);
}

function renderTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload as Point;
  return <div className="adm-tooltip"><strong>{rupees(point.revenuePaise)}</strong><span>{point.label} · {point.orders} {point.orders === 1 ? "order" : "orders"}</span></div>;
}

export function RevenueChart({ points, period }: { points: Point[]; period: string }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const hasSales = points.some((point) => point.revenuePaise > 0);
  const data = points.map((point) => ({ ...point, rupees: point.revenuePaise / 100 }));
  const ticks = cleanTicks(Math.max(...data.map((point) => point.rupees)));

  return <figure className="adm-chart" aria-label={`Revenue over the last ${period}`}>
    <div className="adm-segmented adm-chart-switch" role="group" aria-label="Show revenue as">
      <button type="button" className={view === "chart" ? "active" : undefined} aria-pressed={view === "chart"} onClick={() => setView("chart")}><ChartColumn size={15} aria-hidden="true" /> Chart</button>
      <button type="button" className={view === "table" ? "active" : undefined} aria-pressed={view === "table"} onClick={() => setView("table")}><Table2 size={15} aria-hidden="true" /> Table</button>
    </div>
    {view === "table" ? <div className="adm-chart-table">
      <table className="adm-table compact">
        <thead><tr><th scope="col">Period</th><th scope="col" className="adm-num">Orders</th><th scope="col" className="adm-num">Revenue</th></tr></thead>
        <tbody>{points.map((point) => <tr key={point.key}><td>{point.label}</td><td className="adm-num">{point.orders}</td><td className="adm-num">{rupees(point.revenuePaise)}</td></tr>)}</tbody>
      </table>
    </div> : !hasSales ? <p className="adm-chart-empty">No sales in the last {period} yet.</p> : <div className="adm-chart-plot">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 12, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="#efe9ed" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#e2dae0" }} tick={{ fill: AXIS_TEXT, fontSize: 11 }} interval="preserveStartEnd" minTickGap={16} tickMargin={8} />
          <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={(rupees: number) => compactRupees(rupees * 100)} width={56} tickLine={false} axisLine={false} tick={{ fill: AXIS_TEXT, fontSize: 11 }} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#7d479610" }} content={renderTooltip} isAnimationActive={false} />
          <Bar dataKey="rupees" name="Revenue" fill={BAR} activeBar={{ fill: BAR_ACTIVE }} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>}
  </figure>;
}

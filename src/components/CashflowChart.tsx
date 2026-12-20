"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney, formatNumber } from "./decisionPresentation";
import type { CashTimelinePoint } from "@/types/domain";

interface CashflowChartProps {
  timeline: CashTimelinePoint[];
  limitTry: number;
  exceedsLimit: boolean;
}

interface ChartPoint extends CashTimelinePoint {
  balanceMillions: number;
}

function CashTooltip({ active, payload }: { active?: boolean; payload?: { payload: ChartPoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="chart-tooltip">
      <strong>{point.label}</strong>
      <span>Bakiye <b>{formatMoney(point.cumulativeBalanceTry)}</b></span>
      <span>Hareket <b>{formatMoney(point.cashDeltaTry)}</b></span>
      <span>Limit farkı <b>{formatMoney(point.cumulativeBalanceTry - point.limitTry)}</b></span>
    </div>
  );
}

export function CashflowChart({ timeline, limitTry, exceedsLimit }: CashflowChartProps) {
  const gradientId = `cash-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const limit = -limitTry / 1_000_000;
  const data: ChartPoint[] = timeline.map((point) => ({
    ...point, balanceMillions: point.cumulativeBalanceTry / 1_000_000,
  }));
  const low = Math.floor(Math.min(limit - 1, ...data.map((point) => point.balanceMillions)));
  const high = Math.ceil(Math.max(2, ...data.map((point) => point.balanceMillions)));
  const days = Array.from(new Set(data.map((point) => point.day)));
  const color = "var(--balance)";

  return (
    <figure>
      <div className="cashflow-plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart accessibilityLayer data={data} margin={{ top: 12, right: 32, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                <stop offset="100%" stopColor={color} stopOpacity={0.035} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--line)" />
            <XAxis dataKey="day" type="number" domain={["dataMin", "dataMax"]} ticks={days}
              tickFormatter={(day) => `Gün ${day}`} tickLine={false} axisLine={false}
              tick={{ fontSize: 11, fill: "var(--muted)" }} tickMargin={9} />
            <YAxis domain={[low, high]} tickCount={6} tickLine={false} axisLine={false} width={37}
              tickFormatter={formatNumber} tick={{ fontSize: 11, fill: "var(--muted)" }} />
            <Tooltip isAnimationActive={false} content={<CashTooltip />} />
            <ReferenceLine y={0} stroke="var(--muted)" strokeOpacity={0.35} />
            <ReferenceLine y={limit} stroke={exceedsLimit ? "var(--danger-chart)" : "var(--green)"} strokeWidth={1.5} strokeDasharray="5 4"
              label={{ value: "Limit", position: "insideTopRight", fill: exceedsLimit ? "var(--danger-chart)" : "var(--green)", fontSize: 12 }} />
            <Area type="stepAfter" dataKey="balanceMillions" baseValue={0} stroke={color} strokeWidth={2.3}
              fill={`url(#${gradientId})`} isAnimationActive={false}
              dot={{ r: 3.5, fill: "var(--surface)", stroke: color, strokeWidth: 2 }}
              activeDot={{ r: 5, fill: color, stroke: "var(--surface)", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        {timeline.map((point) => `${point.label}: ${formatMoney(point.cumulativeBalanceTry)}`).join(". ")}.
        Nakit limiti {formatMoney(limitTry)}.
      </figcaption>
    </figure>
  );
}

"use client";

import { useState } from "react";
import { CHART_TONE, type ChartTone } from "../lib/chart-tone";
import { cn } from "../lib/cn";

export type BarChartSeries<K extends string = string> = { id: K; label: string; tone: ChartTone };
export type BarChartItem<K extends string = string> = {
  id: string;
  /** Short name under the bar, e.g. "22 Dec". */
  label: string;
  /** Full name for the line above the chart and for screen readers. */
  detail?: string;
  /** One value for each series, 0 or more. */
  parts: Record<K, number>;
};

export type BarChartProps<K extends string = string> = {
  /** What the chart shows. For screen readers. */
  label: string;
  data: BarChartItem<K>[];
  /** Parts of each bar, from the bottom up. */
  series: BarChartSeries<K>[];
  /** Exact value, e.g. "₹12,400". */
  formatValue: (value: number) => string;
  /** Short value on top of a bar, e.g. "₹12K". Default: formatValue. */
  formatShort?: (value: number) => string;
  className?: string;
};

/** Bars side by side, e.g. money for each week. Pointing at a bar or tapping it shows its exact values. */
export function BarChart<K extends string>({ label, data, series, formatValue, formatShort = formatValue, className }: BarChartProps<K>) {
  const [activeId, setActiveId] = useState<string>();
  const totalOf = ({ parts }: BarChartItem<K>) => series.reduce((sum, { id }) => sum + parts[id], 0);
  const highest = Math.max(0, ...data.map(totalOf));
  const active = data.find((item) => item.id === activeId) ?? data.at(-1);

  return (
    <div className={cn("relative flex min-w-0 flex-col gap-4", className)}>
      <div aria-hidden="true" className="flex flex-col gap-4">
        {active && (
          <div className="flex flex-col gap-1 text-small">
            <p className="font-medium">{active.detail ?? active.label}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {series.map(({ id, label: name, tone }) => (
                <li key={id} className="flex items-center gap-2">
                  <span className={cn("size-2.5 rounded-xs", CHART_TONE[tone])} />
                  <span className="text-muted-foreground">{name}</span>
                  <span className="font-medium tabular-nums">{formatValue(active.parts[id])}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex h-44 items-stretch" onPointerLeave={() => setActiveId(undefined)}>
          {data.map((item) => {
            const total = totalOf(item);
            return (
              <div
                key={item.id}
                data-bar={item.id}
                className={cn("flex min-w-0 flex-1 flex-col rounded-control", item.id === activeId && "bg-muted")}
                onPointerEnter={() => setActiveId(item.id)}
                onPointerDown={() => setActiveId(item.id)}
              >
                {/* The value stands on the bar, so the bar never uses the full height. */}
                <div className="flex flex-1 flex-col items-center justify-end border-b border-border">
                  {total > 0 && (
                    <>
                      <span className="shrink-0 pb-1 text-caption tabular-nums">{formatShort(total)}</span>
                      <div className="flex min-h-1 w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm px-0.5" style={{ height: `${(total / highest) * 82}%` }}>
                        {series
                          .filter(({ id }) => item.parts[id] > 0)
                          .map(({ id, tone }) => (
                            <span key={id} className={cn("w-full last:rounded-t-sm", CHART_TONE[tone])} style={{ flexGrow: item.parts[id] }} />
                          ))}
                      </div>
                    </>
                  )}
                </div>
                <span className="min-h-9 w-min self-center pt-1 text-center text-caption leading-tight text-muted-foreground sm:w-auto">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      {/* The same numbers for screen readers. Around the table, because a table is never narrower than its text. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <td />
              {series.map(({ id, label: name }) => (
                <th key={id} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.detail ?? item.label}</th>
                {series.map(({ id }) => (
                  <td key={id}>{formatValue(item.parts[id])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

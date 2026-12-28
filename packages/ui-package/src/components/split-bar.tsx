import { CHART_TONE, type ChartTone } from "../lib/chart-tone";
import { cn } from "../lib/cn";

export type SplitBarPart = { id: string; label: string; /** 0 or more. */ value: number; tone: ChartTone };

export type SplitBarProps = {
  /** What is split. For screen readers. */
  label: string;
  /** Up to 4 parts. Together they are the whole. */
  parts: SplitBarPart[];
  /** e.g. "₹12,400". */
  formatValue: (value: number) => string;
  className?: string;
};

/** One amount split into its parts, e.g. who gets the money of a booking. Each part has its amount and share as text. */
export function SplitBar({ label, parts, formatValue, className }: SplitBarProps) {
  const total = parts.reduce((sum, { value }) => sum + value, 0);
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div aria-hidden="true" className="flex h-7 gap-0.5">
        {total === 0 && <span className="flex-1 rounded-sm bg-muted" />}
        {parts
          .filter(({ value }) => value > 0)
          .map(({ id, value, tone }) => (
            <span key={id} className={cn("min-w-1 basis-0 rounded-sm", CHART_TONE[tone])} style={{ flexGrow: value }} />
          ))}
      </div>
      <ul aria-label={label} className="flex flex-col divide-y divide-border">
        {parts.map(({ id, label: name, value, tone }) => (
          <li key={id} className="flex items-center gap-3 py-2">
            <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-xs", CHART_TONE[tone])} />
            <span className="min-w-0 flex-1">{name}</span>
            <span className="font-medium tabular-nums">{formatValue(value)}</span>
            <span className="w-11 text-right text-small text-muted-foreground tabular-nums">{total > 0 ? Math.round((value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

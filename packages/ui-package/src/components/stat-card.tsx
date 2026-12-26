import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Card } from "./card";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";

const TREND_TONE = {
  good: "text-success-subtle-foreground",
  bad: "text-danger-subtle-foreground",
  neutral: "text-muted-foreground",
} as const;

export type StatCardProps = {
  label: ReactNode;
  /** Ready-to-show value, e.g. "₹42,300" or "18". */
  value: ReactNode;
  hint?: ReactNode;
  /** `tone` says if the change is good. More cancellations go "up" but are "bad". */
  trend?: { direction: "up" | "down"; label: ReactNode; tone?: keyof typeof TREND_TONE };
  icon?: ReactNode;
  className?: string;
  classNames?: Partial<Record<"label" | "value" | "hint" | "trend" | "icon", string>>;
};

/** One number for a dashboard. */
export function StatCard({ label, value, hint, trend, icon, className, classNames = {} }: StatCardProps) {
  return (
    <Card padding="sm" className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-small text-muted-foreground", classNames.label)}>{label}</p>
        {icon && (
          <span aria-hidden="true" className={cn("text-muted-foreground", classNames.icon)}>
            {icon}
          </span>
        )}
      </div>
      <p className={cn("font-display text-h3 font-semibold tabular-nums", classNames.value)}>{value}</p>
      {trend && (
        <p className={cn("flex items-center gap-1 text-small", TREND_TONE[trend.tone ?? "neutral"], classNames.trend)}>
          {trend.direction === "up" ? <ChevronUpIcon label="Up" /> : <ChevronDownIcon label="Down" />}
          {trend.label}
        </p>
      )}
      {hint && <p className={cn("text-caption text-muted-foreground", classNames.hint)}>{hint}</p>}
    </Card>
  );
}

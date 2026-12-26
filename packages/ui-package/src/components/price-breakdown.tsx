import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Price } from "./price";

export type PriceBreakdownLine = {
  id: string;
  label: ReactNode;
  /** How it was worked out, e.g. "12 km × ₹14". */
  detail?: ReactNode;
  /** Rupees. Negative for a discount. */
  amount: number;
};

export type PriceBreakdownProps = {
  lines: PriceBreakdownLine[];
  /** Rupees. Shown as given; it is never added up here. */
  total: number;
  totalLabel?: ReactNode;
  /** Small print under the total, e.g. what happens to the deposit. */
  note?: ReactNode;
  className?: string;
  classNames?: Partial<Record<"root" | "line" | "total" | "note", string>>;
};

/** Every part of a price, then the total. For checkout and receipts. */
export function PriceBreakdown({ lines, total, totalLabel = "Total", note, className, classNames = {} }: PriceBreakdownProps) {
  return (
    <div className={cn("w-full min-w-0", className, classNames.root)}>
      <dl className="flex flex-col gap-3">
        {lines.map((line) => (
          <div key={line.id} className={cn("flex items-start justify-between gap-4", classNames.line)}>
            <dt className="min-w-0">
              {line.label}
              {line.detail && <span className="block text-caption text-muted-foreground">{line.detail}</span>}
            </dt>
            <dd className="shrink-0">
              <Price amount={line.amount} size="sm" />
            </dd>
          </div>
        ))}
        <div className={cn("flex items-baseline justify-between gap-4 border-t border-border pt-3 font-semibold", classNames.total)}>
          <dt>{totalLabel}</dt>
          <dd className="shrink-0">
            <Price amount={total} size="lg" />
          </dd>
        </div>
      </dl>
      {note && <p className={cn("mt-3 text-small text-muted-foreground", classNames.note)}>{note}</p>}
    </div>
  );
}

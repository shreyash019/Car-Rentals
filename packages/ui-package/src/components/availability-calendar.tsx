"use client";

import type { DateValue } from "@internationalized/date";
import { RangeCalendar } from "react-aria-components";
import { cn } from "../lib/cn";
import { CalendarMonths, rangeCellClass } from "./calendar-parts";

/** Both days are included. */
export type BlockedRange = { start: DateValue; end: DateValue };

export type AvailabilityCalendarProps = {
  /** Read by screen readers, e.g. "Availability of Honda City". */
  label: string;
  /** Days that are already taken. They are crossed out and can't be chosen. */
  blockedRanges: BlockedRange[];
  value: BlockedRange | null;
  onChange: (value: BlockedRange) => void;
  minValue?: DateValue;
  /** Default 1. Use 2 only where there is room. */
  visibleMonths?: 1 | 2;
  /** Shows taken days without letting the user choose. */
  readOnly?: boolean;
  className?: string;
  classNames?: Partial<Record<"root" | "calendar" | "legend", string>>;
};

/** Always-open calendar that shows taken days and lets the user choose a free range. */
export function AvailabilityCalendar({
  label,
  blockedRanges,
  value,
  onChange,
  minValue,
  visibleMonths = 1,
  readOnly,
  className,
  classNames = {},
}: AvailabilityCalendarProps) {
  return (
    <div className={cn("w-fit max-w-full min-w-0", className, classNames.root)}>
      <RangeCalendar
        aria-label={label}
        value={value}
        onChange={onChange}
        minValue={minValue}
        isReadOnly={readOnly}
        isDateUnavailable={(date) => blockedRanges.some((r) => date.compare(r.start) >= 0 && date.compare(r.end) <= 0)}
        visibleDuration={{ months: visibleMonths }}
        className={cn("-m-1 overflow-x-auto p-1", classNames.calendar)}
      >
        <CalendarMonths visibleMonths={visibleMonths} cellClass={rangeCellClass} />
      </RangeCalendar>
      <ul className={cn("mt-3 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground", classNames.legend)}>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="line-through">
            12
          </span>
          Taken
        </li>
        {!readOnly && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm bg-primary" />
            Your choice
          </li>
        )}
      </ul>
    </div>
  );
}

"use client";

import {
  Button as AriaButton,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  Heading,
  type CalendarCellRenderProps,
  type DateSegmentRenderProps,
} from "react-aria-components";
import { cn } from "../lib/cn";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

// Shared by DateRangePicker, DateTimePicker and AvailabilityCalendar. Not exported from the package.

export const NAV_BUTTON =
  "grid size-8 place-items-center rounded-control text-foreground outline-none hover:bg-muted data-disabled:opacity-40 data-focus-visible:focus-halo";

export const segmentClass = ({ isPlaceholder, isFocused, type }: DateSegmentRenderProps) =>
  cn(
    "rounded-sm tabular-nums outline-none",
    type !== "literal" && "px-0.5",
    isFocused ? "bg-primary text-primary-foreground" : isPlaceholder && "text-muted-foreground",
  );

export const rangeCellClass = ({
  isSelected,
  isSelectionStart,
  isSelectionEnd,
  isOutsideMonth,
  isUnavailable,
  isDisabled,
  isHovered,
}: CalendarCellRenderProps) =>
  cn(
    "grid size-9 cursor-default place-items-center text-small tabular-nums outline-none data-focus-visible:relative data-focus-visible:z-10 data-focus-visible:focus-halo",
    isOutsideMonth && "invisible",
    !isSelected && "rounded-control",
    !isSelected && isHovered && "bg-muted",
    isSelected && !isSelectionStart && !isSelectionEnd && "bg-primary-subtle text-primary-subtle-foreground",
    (isSelectionStart || isSelectionEnd) && "bg-primary text-primary-foreground",
    isSelectionStart && "rounded-s-control",
    isSelectionEnd && "rounded-e-control",
    isUnavailable && "text-muted-foreground line-through",
    isDisabled && "opacity-40",
  );

export const dayCellClass = ({ isSelected, isOutsideMonth, isUnavailable, isDisabled, isHovered }: CalendarCellRenderProps) =>
  cn(
    "grid size-9 cursor-default place-items-center rounded-control text-small tabular-nums outline-none data-focus-visible:focus-halo",
    isOutsideMonth && "invisible",
    isSelected ? "bg-primary text-primary-foreground" : isHovered && "bg-muted",
    isUnavailable && "text-muted-foreground line-through",
    isDisabled && "opacity-40",
  );

/** Month title, previous/next buttons and the day grid. Put it inside a React Aria Calendar or RangeCalendar. */
export function CalendarMonths({
  visibleMonths = 1,
  cellClass,
}: {
  visibleMonths?: 1 | 2;
  cellClass: (props: CalendarCellRenderProps) => string;
}) {
  return (
    <>
      <header className="mb-2 flex items-center justify-between gap-2">
        <AriaButton slot="previous" className={NAV_BUTTON}>
          <ChevronLeftIcon />
        </AriaButton>
        <Heading className="text-small font-semibold" />
        <AriaButton slot="next" className={NAV_BUTTON}>
          <ChevronRightIcon />
        </AriaButton>
      </header>
      <div className="flex gap-6">
        {Array.from({ length: visibleMonths }, (_, i) => (
          <CalendarGrid key={i} offset={i ? { months: i } : undefined} className="border-collapse">
            <CalendarGridHeader>
              {(day) => (
                <CalendarHeaderCell className="size-9 text-caption font-medium text-muted-foreground">{day}</CalendarHeaderCell>
              )}
            </CalendarGridHeader>
            <CalendarGridBody>{(date) => <CalendarCell date={date} className={cellClass} />}</CalendarGridBody>
          </CalendarGrid>
        ))}
      </div>
    </>
  );
}

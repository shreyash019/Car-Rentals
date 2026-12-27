"use client";

import type { ReactNode } from "react";
import {
  Button as AriaButton,
  DateInput,
  DateRangePicker as AriaDateRangePicker,
  DateSegment,
  Dialog,
  FieldError,
  Group,
  Label,
  Popover,
  RangeCalendar,
  Text,
  type DateRangePickerProps as AriaDateRangePickerProps,
  type DateValue,
} from "react-aria-components";
import { cn } from "../lib/cn";
import { controlVariants, type ControlVariantProps } from "../lib/control";
import { CalendarMonths, NAV_BUTTON, rangeCellClass, segmentClass } from "./calendar-parts";
import { CalendarIcon } from "./icons";

export type DateRangePickerProps<T extends DateValue> = Omit<
  AriaDateRangePickerProps<T>,
  "children" | "className" | "isInvalid"
> &
  ControlVariantProps & {
    label?: ReactNode;
    hint?: ReactNode;
    error?: ReactNode;
    /** Months side by side in the calendar (2 is nice on desktop). Default 1. */
    visibleMonths?: 1 | 2;
    className?: string;
    classNames?: Partial<Record<"root" | "label" | "control" | "popover" | "calendar" | "hint" | "error", string>>;
  };

/**
 * Pick-up / return dates. Type the dates or pick them in the calendar.
 * Values are @internationalized/date objects: use today(), parseDate() from @car-rentals/ui.
 * For form posts, use startName / endName.
 */
export function DateRangePicker<T extends DateValue>({
  label,
  hint,
  error,
  visibleMonths = 1,
  variant,
  size,
  isRequired,
  className,
  classNames = {},
  ...props
}: DateRangePickerProps<T>) {
  return (
    <AriaDateRangePicker
      {...props}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
      className={cn("w-full min-w-0", className, classNames.root)}
    >
      {label && (
        <Label className={cn("label", classNames.label)}>
          {label}
          {isRequired && (
            <span aria-hidden="true" className="ms-0.5 text-danger-subtle-foreground">
              *
            </span>
          )}
        </Label>
      )}
      <Group className={cn(controlVariants({ variant, size }), "[--field-pe:0.375rem]", classNames.control)}>
        <div className="flex items-center gap-1">
          <DateInput slot="start" className="flex min-w-0">
            {(segment) => <DateSegment segment={segment} className={segmentClass} />}
          </DateInput>
          <span aria-hidden="true" className="px-1 text-muted-foreground">
            –
          </span>
          <DateInput slot="end" className="flex min-w-0 flex-1">
            {(segment) => <DateSegment segment={segment} className={segmentClass} />}
          </DateInput>
          <AriaButton className={cn(NAV_BUTTON, "-my-1 ms-auto text-muted-foreground")}>
            <CalendarIcon />
          </AriaButton>
        </div>
      </Group>
      {hint && !error && (
        <Text slot="description" className={cn("hint", classNames.hint)}>
          {hint}
        </Text>
      )}
      <FieldError className={cn("error-text", classNames.error)}>{error}</FieldError>

      <Popover placement="bottom start" offset={6} className={cn("overlay-panel overlay-pop z-50", classNames.popover)}>
        <Dialog className="p-3 outline-none">
          <RangeCalendar visibleDuration={{ months: visibleMonths }} className={classNames.calendar}>
            <CalendarMonths visibleMonths={visibleMonths} cellClass={rangeCellClass} />
          </RangeCalendar>
        </Dialog>
      </Popover>
    </AriaDateRangePicker>
  );
}

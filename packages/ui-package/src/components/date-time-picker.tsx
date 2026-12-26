"use client";

import { useId, useState, type ReactNode } from "react";
import {
  CalendarDate,
  CalendarDateTime,
  toCalendarDate,
  type DateValue,
} from "@internationalized/date";
import {
  Button as AriaButton,
  Calendar,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Popover,
} from "react-aria-components";
import { cn } from "../lib/cn";
import { controlVariants, type ControlVariantProps } from "../lib/control";
import { CalendarMonths, NAV_BUTTON, dayCellClass, segmentClass } from "./calendar-parts";
import { FieldError, FieldHint } from "./form-field";
import { CalendarIcon } from "./icons";
import { Select } from "./select";

export type DateTimePickerProps = ControlVariantProps & {
  label: ReactNode;
  value: CalendarDateTime | null;
  /** Called with null until both a date and a time are chosen. */
  onChange: (value: CalendarDateTime | null) => void;
  /** Earlier dates and times can't be chosen. */
  minValue?: CalendarDateTime;
  /** Minutes between the times in the list. Default 30. */
  minuteStep?: 15 | 30 | 60;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  classNames?: Partial<Record<"root" | "label" | "date" | "time" | "popover" | "hint" | "error", string>>;
};

const DAY_MINUTES = 24 * 60;
const pad = (n: number) => String(n).padStart(2, "0");

function timeLabel(minutes: number) {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${pad(minutes % 60)} ${hour < 12 ? "am" : "pm"}`;
}

const minutesOf = (value: CalendarDateTime) => value.hour * 60 + value.minute;

/** The first minute of `date` that may be chosen. */
function firstMinute(date: CalendarDate | null, minValue: CalendarDateTime | undefined) {
  if (!date || !minValue) return 0;
  const days = date.compare(toCalendarDate(minValue));
  return days > 0 ? 0 : days < 0 ? DAY_MINUTES : minutesOf(minValue);
}

/** One date and a time from a list, e.g. a pick-up or return time. Values have no time zone. */
export function DateTimePicker({
  label,
  value,
  onChange,
  minValue,
  minuteStep = 30,
  hint,
  error,
  required,
  disabled,
  variant,
  size,
  className,
  classNames = {},
}: DateTimePickerProps) {
  const id = useId();
  // Half-finished input: a date without a time, or a time without a date.
  const [draft, setDraft] = useState<{ date: CalendarDate | null; minutes: number | null }>({ date: null, minutes: null });
  const date = value ? toCalendarDate(value) : draft.date;
  const minutes = value ? minutesOf(value) : draft.minutes;

  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const from = firstMinute(date, minValue);
  const options = Array.from({ length: DAY_MINUTES / minuteStep }, (_, i) => i * minuteStep)
    // Keep a chosen time in the list even if it doesn't fit the step.
    .concat(minutes !== null && minutes % minuteStep !== 0 ? [minutes] : [])
    .sort((a, b) => a - b)
    .map((m) => ({ value: m, label: timeLabel(m), disabled: m < from }));

  function update(nextDate: CalendarDate | null, nextMinutes: number | null) {
    // A time that is too early for the new date is cleared, so the user chooses again.
    const allowed = nextMinutes !== null && nextMinutes >= firstMinute(nextDate, minValue) ? nextMinutes : null;
    setDraft({ date: nextDate, minutes: allowed });
    onChange(
      nextDate && allowed !== null
        ? new CalendarDateTime(nextDate.year, nextDate.month, nextDate.day, Math.floor(allowed / 60), allowed % 60)
        : null,
    );
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={messageId}
      className={cn("w-full min-w-0", className, classNames.root)}
    >
      <span id={`${id}-label`} className={cn("label", classNames.label)}>
        {label}
        {required && (
          <span aria-hidden="true" className="ms-0.5 text-danger-subtle-foreground">
            *
          </span>
        )}
      </span>
      <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
        <DatePicker
          aria-label="Date"
          value={date}
          onChange={(next: DateValue | null) => update(next && toCalendarDate(next), minutes)}
          minValue={minValue && toCalendarDate(minValue)}
          isRequired={required}
          isDisabled={disabled}
          isInvalid={Boolean(error)}
          className="min-w-0"
        >
          <Group className={cn(controlVariants({ variant, size }), "[--field-pe:0.375rem]", classNames.date)}>
            <div className="flex items-center">
              <DateInput className="flex min-w-0 flex-1">
                {(segment) => <DateSegment segment={segment} className={segmentClass} />}
              </DateInput>
              <AriaButton className={cn(NAV_BUTTON, "-my-1 ms-auto text-muted-foreground")}>
                <CalendarIcon />
              </AriaButton>
            </div>
          </Group>
          <Popover placement="bottom start" offset={6} className={cn("overlay-panel overlay-pop z-50", classNames.popover)}>
            <Dialog className="p-3 outline-none">
              <Calendar>
                <CalendarMonths cellClass={dayCellClass} />
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <Select
          aria-label="Time"
          aria-invalid={error ? true : undefined}
          placeholder="Time"
          options={options}
          value={minutes ?? ""}
          onChange={(e) => update(date, e.target.value === "" ? null : Number(e.target.value))}
          required={required}
          disabled={disabled}
          variant={variant}
          size={size}
          classNames={{ control: classNames.time }}
        />
      </div>
      {error ? (
        <FieldError id={messageId} className={classNames.error}>
          {error}
        </FieldError>
      ) : (
        hint && (
          <FieldHint id={messageId} className={classNames.hint}>
            {hint}
          </FieldHint>
        )
      )}
    </div>
  );
}

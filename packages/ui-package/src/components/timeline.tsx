import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { CheckIcon, XIcon } from "./icons";

export type TimelineItem = {
  id: string;
  title: ReactNode;
  /** Ready-to-show text, e.g. "27 Dec 2026, 10:00 am". */
  time?: ReactNode;
  description?: ReactNode;
  /** Default "complete". */
  status?: "complete" | "current" | "upcoming" | "failed";
};

const DOT = {
  complete: "border-primary bg-primary text-primary-foreground",
  current: "border-primary bg-surface",
  upcoming: "border-border bg-surface",
  failed: "border-danger bg-danger text-danger-foreground",
} as const;

const STATUS_TEXT = { complete: "Done", current: "Now", upcoming: "Not yet", failed: "Stopped here" } as const;

export type TimelineProps = {
  /** Oldest first. */
  items: TimelineItem[];
  className?: string;
  classNames?: Partial<Record<"root" | "item" | "dot" | "title" | "time" | "description", string>>;
};

/** What happened and when, e.g. the history of a booking. For steps the user works through, use Stepper. */
export function Timeline({ items, className, classNames = {} }: TimelineProps) {
  return (
    <ol className={cn("flex flex-col", className, classNames.root)}>
      {items.map(({ id, title, time, description, status = "complete" }, i) => (
        <li
          key={id}
          aria-current={status === "current" ? "step" : undefined}
          className={cn("relative flex gap-3 pb-6 last:pb-0", classNames.item)}
        >
          {i < items.length - 1 && (
            <span aria-hidden="true" className="absolute top-6 bottom-0 left-2.5 w-0.5 -translate-x-1/2 bg-border" />
          )}
          <span
            aria-hidden="true"
            className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", DOT[status], classNames.dot)}
          >
            {status === "complete" && <CheckIcon className="size-3" />}
            {status === "failed" && <XIcon className="size-3" />}
            {status === "current" && <span className="size-2 rounded-full bg-primary" />}
          </span>
          <div className="min-w-0">
            <p className={cn("text-small font-medium", status === "upcoming" && "text-muted-foreground", classNames.title)}>
              {title}
              <span className="sr-only"> ({STATUS_TEXT[status]})</span>
            </p>
            {time && <p className={cn("text-caption text-muted-foreground", classNames.time)}>{time}</p>}
            {description && <p className={cn("mt-1 text-small text-muted-foreground", classNames.description)}>{description}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

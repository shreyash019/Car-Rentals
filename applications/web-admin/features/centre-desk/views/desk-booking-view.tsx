import type { ReactNode } from "react";
import Link from "next/link";
import type { DeskBookingView } from "@car-rentals/core";
import { Alert, Badge, Card } from "@car-rentals/ui";
import { CarRecordsView, FactList } from "@car-rentals/web-kit/views";

type DeskBookingFrameViewProps = { booking: DeskBookingView; deskHref: string; /** The next step. */ children: ReactNode };

/** Who and which car, next to what has to be done now. On a phone the task comes second, after the names. */
export function DeskBookingFrameView({ booking, deskHref, children }: DeskBookingFrameViewProps) {
  const { id, customer, state, facts, lateNote, cancelNote, records } = booking;
  return (
    <>
      <Link href={deskHref} className="link self-start">
        Back to the desk
      </Link>
      <div className="grid items-start gap-gutter xl:grid-cols-2">
        <Card as="section" aria-labelledby="customer">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="customer" className="text-h3">
              {customer}
            </h2>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="font-mono text-small text-muted-foreground">{id}</p>
          {lateNote && (
            <Alert tone="warning" title="This car is late">
              {lateNote}
            </Alert>
          )}
          {cancelNote && (
            <Alert tone="neutral" title="Why it was cancelled">
              {cancelNote}
            </Alert>
          )}
          <FactList facts={facts} />
          <CarRecordsView records={records} />
        </Card>
        <Card as="section" aria-labelledby="task">
          {children}
        </Card>
      </div>
    </>
  );
}

/** Heading and text of the next step. */
export function TaskView({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <>
      <h2 id="task" className="text-h3">
        {title}
      </h2>
      <p>{text}</p>
      {children}
    </>
  );
}

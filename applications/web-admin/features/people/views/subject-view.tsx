import type { ReactNode } from "react";
import Link from "next/link";
import { Alert, Badge, Button, Card } from "@car-rentals/ui";
import { CheckStepsView } from "@car-rentals/web-kit/views";
import type { Subject } from "../hooks/use-people";

type SubjectViewProps = {
  subject: Subject;
  facts: ReactNode;
  /** Yes or no, while a check waits. */
  decision?: ReactNode;
  block?: ReactNode;
};

export function SubjectView({ subject, facts, decision, block }: SubjectViewProps) {
  const { typeLabel, name, state, progress, papers, rejectionReason, links } = subject;
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <Card as="section" aria-labelledby="name">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="name">
            {name}
          </h2>
          <Badge tone={state.tone}>{state.label}</Badge>
        </div>
        <p className="text-small text-muted-foreground">{typeLabel}</p>
        {facts}
        {links.length > 0 && (
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map(({ label, href }) => (
              <li key={label}>
                <Link href={href} className="link">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="flex flex-col gap-gutter">
        <Card as="section" aria-labelledby="papers">
          <h2 id="papers">
            Papers and check
          </h2>
          <CheckStepsView progress={progress} />
          {papers.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {papers.map(({ label, file, time }) => (
                <li key={label} className="flex flex-col">
                  <span className="font-medium">{label}</span>
                  <span className="text-small break-words text-muted-foreground">
                    {file} · {time}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No papers were sent yet.</p>
          )}
          {rejectionReason && (
            <Alert tone="neutral" title="Why it wasn't approved">
              {rejectionReason}
            </Alert>
          )}
          {decision}
        </Card>
        {block}
      </div>
    </div>
  );
}

export function DecisionView({ isApproving, onApprove, children }: { isApproving: boolean; onApprove: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <p className="text-small text-muted-foreground">The demo keeps only the names of the files. The real pages would show the papers.</p>
      <Button onClick={onApprove} loading={isApproving} className="w-full sm:w-auto sm:self-start">
        Approve
      </Button>
      {children}
    </div>
  );
}

const EFFECTS: Record<Subject["type"], string> = {
  PARTNER: "Customers can't find or book the cars of a blocked partner. Bookings that exist stay.",
  DRIVER: "A blocked driver goes offline and gets no new trips. Trips they already have stay.",
  CUSTOMER: "A blocked customer can't make new bookings. Bookings they already have stay, and they can still write to support.",
  VEHICLE: "",
};

type BlockPanelViewProps = { type: Subject["type"]; blockedReason?: string; isUnblocking: boolean; onUnblock: () => void; children: ReactNode };

export function BlockPanelView({ type, blockedReason, isUnblocking, onUnblock, children }: BlockPanelViewProps) {
  return (
    <Card as="section" aria-labelledby="block">
      <h2 id="block">
        Block
      </h2>
      <p>{EFFECTS[type]}</p>
      {blockedReason ? (
        <>
          <Alert tone="danger" title="Blocked now">
            {blockedReason}
          </Alert>
          <Button variant="outline" onClick={onUnblock} loading={isUnblocking} className="w-full sm:w-auto sm:self-start">
            Take the block away
          </Button>
        </>
      ) : (
        children
      )}
    </Card>
  );
}

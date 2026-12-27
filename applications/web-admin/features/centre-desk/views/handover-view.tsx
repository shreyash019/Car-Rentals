import type { ReactNode } from "react";
import Link from "next/link";
import type { DeskBookingView } from "@car-rentals/core";
import { Alert, Badge, Button, buttonVariants } from "@car-rentals/ui";
import type { DeskLinks, ReadyAction } from "../hooks/use-desk-booking";
import { TaskView } from "./desk-booking-view";

type HandoverViewProps = {
  booking: DeskBookingView;
  links: DeskLinks;
  ready: ReadyAction;
  form: ReactNode;
  /** Only while it can be refused. */
  refuse?: ReactNode;
};

export function HandoverView({ booking, links, ready, form, refuse }: HandoverViewProps) {
  const { step, handoverFrom, isCarHere, licence } = booking;
  switch (step) {
    case "PREPARE":
      return (
        <TaskView title="Get the car ready" text="Clean the car, check it and fill it up. The customer sees when it is ready.">
          {!isCarHere && (
            <Alert tone="warning" title="The car isn't here yet">
              Another customer still has it. Take it back first.
            </Alert>
          )}
          {ready.error && <Alert tone="danger">{ready.error}</Alert>}
          <Button size="lg" onClick={ready.onReady} loading={ready.isBusy} disabled={!isCarHere} className="w-full sm:w-auto sm:self-start">
            The car is ready
          </Button>
          {refuse}
        </TaskView>
      );
    case "TOO_EARLY":
      return <TaskView title="The car is ready" text={`You can hand it over from ${handoverFrom}.`} />;
    case "HAND_OVER":
      return licence.isApproved ? (
        <TaskView title="Hand over the car" text="Look at the car together with the customer, and write down what you see. At the return you compare it with this.">
          {form}
          {refuse}
        </TaskView>
      ) : (
        <TaskView title="Don't hand over the car" text="The driving licence isn't approved. An admin has to approve it first. This page updates by itself.">
          <p className="flex flex-wrap items-center justify-between gap-2">
            Driving licence <Badge tone={licence.state.tone}>{licence.state.label}</Badge>
          </p>
          {refuse}
        </TaskView>
      );
    case "CANCELLED":
      return <TaskView title="The booking is cancelled" text="Keep the car here. The customer gets the money back." />;
    case "MISSED":
      return <TaskView title="The customer didn't come" text="The time of this booking is over. Keep the car here." />;
    default:
      return (
        <TaskView title="The handover is done" text="The next step is the return.">
          <Link href={links.takeBack} className={buttonVariants({ className: "sm:self-start" })}>
            Go to the return
          </Link>
        </TaskView>
      );
  }
}

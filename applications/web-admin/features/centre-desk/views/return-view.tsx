import type { ReactNode } from "react";
import Link from "next/link";
import type { DeskBookingView } from "@car-rentals/core";
import { Badge, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import type { DeskLinks } from "../hooks/use-desk-booking";
import { TaskView } from "./desk-booking-view";

type ReturnViewProps = { booking: DeskBookingView; links: DeskLinks; form: ReactNode; inspection: ReactNode };

export function ReturnView({ booking, links, form, inspection }: ReturnViewProps) {
  const { step, deposit } = booking;
  switch (step) {
    case "TAKE_BACK":
      return (
        <TaskView title="Take the car back" text="Do this as soon as the car is here, because the time counts. You can look for damage after that.">
          {form}
        </TaskView>
      );
    case "INSPECT":
      return (
        <TaskView title="Inspect the car" text="Compare the car with the photos and the note from the handover. Fees for a late return and missing fuel are added by themselves.">
          {inspection}
        </TaskView>
      );
    case "DONE":
      return (
        <TaskView title="The inspection is finished" text="The customer sees the same list, with your reasons.">
          <p className="flex flex-wrap items-center justify-between gap-2">
            Deposit <Badge tone={deposit.state.tone}>{deposit.state.label}</Badge>
          </p>
          {deposit.result && <PriceBreakdown lines={deposit.result.lines} total={deposit.result.total} totalLabel={deposit.result.totalLabel} />}
        </TaskView>
      );
    case "CANCELLED":
    case "MISSED":
      return <TaskView title="There is no return" text="The customer never had the car." />;
    default:
      return (
        <TaskView title="The customer doesn't have the car yet" text="The handover comes first.">
          <Link href={links.handover} className={buttonVariants({ className: "sm:self-start" })}>
            Go to the handover
          </Link>
        </TaskView>
      );
  }
}

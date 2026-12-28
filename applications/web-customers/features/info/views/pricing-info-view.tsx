import type { ReactNode } from "react";
import Link from "next/link";
import type { PricingView } from "@car-rentals/core";
import { DataTable, Price, buttonVariants } from "@car-rentals/ui";

const TYPE = { id: "type", header: "Car", accessor: "type" } as const;
const getRowId = ({ id }: { id: string }) => id;

export function PricingInfoView({ cab, hourly, selfDrive, deposit, depositKept, returnFees, tax }: PricingView) {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <Mode title="Cab" text="A base charge plus the distance. You pay after the trip." href="/cab" action="Find a cab">
        <DataTable
          caption="Cab prices"
          data={cab}
          getRowId={getRowId}
          columns={[
            TYPE,
            { id: "base", header: "Base charge", align: "right", cell: ({ base }) => <Price amount={base} size="sm" /> },
            { id: "perKm", header: "Per km", align: "right", cell: ({ perKm }) => <Price amount={perKm} size="sm" /> },
          ]}
        />
      </Mode>
      <Mode title="Hourly, with a driver" text="Time plus distance. You pay an estimate first. At the end, your real time and distance count." href="/hourly" action="Book by the hour">
        <DataTable
          caption="Hourly prices"
          data={hourly}
          getRowId={getRowId}
          columns={[
            TYPE,
            { id: "perHour", header: "Per hour", align: "right", cell: ({ perHour }) => <Price amount={perHour} size="sm" /> },
            { id: "perKm", header: "Per km", align: "right", cell: ({ perKm }) => <Price amount={perKm} size="sm" /> },
          ]}
        />
      </Mode>
      <Mode
        title="Self-drive"
        text={`Every car has its own price per day, and a part of a day counts as a full day. You also pay a deposit of ${deposit}. We keep ${depositKept} of it, and the rest goes back to you after the inspection, less any extra charges. You pay for fuel. ${returnFees}`}
        href="/self-drive"
        action="Find a car"
      >
        <DataTable
          caption="Self-drive prices"
          data={selfDrive}
          getRowId={getRowId}
          columns={[TYPE, { id: "perDay", header: "Per day, from", align: "right", cell: ({ perDay }) => <Price amount={perDay} size="sm" /> }]}
        />
      </Mode>
      <p className="text-muted-foreground">Tax is {tax} at the moment. It always has its own line in the price. These are sample prices.</p>
    </div>
  );
}

function Mode({ title, text, href, action, children }: { title: string; text: string; href: string; action: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3">{title}</h2>
        <p>{text}</p>
      </div>
      {children}
      <Link href={href} className={buttonVariants({ variant: "outline", className: "self-start" })}>
        {action}
      </Link>
    </section>
  );
}

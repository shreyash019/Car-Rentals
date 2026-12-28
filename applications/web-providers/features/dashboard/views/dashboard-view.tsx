import type { ReactNode } from "react";
import Link from "next/link";
import { Card, EmptyState, StatCard, buttonVariants } from "@car-rentals/ui";
import { NeedsYouView } from "@car-rentals/web-kit/views";
import type { DashboardState } from "../hooks/use-dashboard";

type DashboardViewProps = Omit<DashboardState, "status" | "today"> & {
  todayCount: number;
  /** What is earned, to pay and pending. */
  money: ReactNode;
  /** Today's bookings. */
  children: ReactNode;
};

export function DashboardView({ needsYou, waiting, cars, drivers, todayCount, money, children }: DashboardViewProps) {
  return (
    <>
      <NeedsYouView items={needsYou} />
      {waiting.length > 0 && (
        <section aria-labelledby="waiting" className="flex flex-col gap-4">
          <h2 id="waiting">Waiting for our team</h2>
          <Card padding="sm">
            <ul className="flex flex-col divide-y divide-border">
              {waiting.map(({ id, href, name, message }) => (
                <li key={id} className="flex flex-col py-3 first:pt-0 last:pb-0">
                  <Link href={href} className="link self-start">
                    {name}
                  </Link>
                  <span className="text-small text-muted-foreground">{message}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
      <section aria-label="Numbers" className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Bookings today" value={todayCount} />
        <StatCard label="Cars customers can book" value={`${cars.listed} of ${cars.all}`} />
        <StatCard className="max-md:col-span-2" label="Drivers online" value={`${drivers.online} of ${drivers.all}`} />
      </section>
      {money}
      <section aria-labelledby="today" className="flex max-w-3xl flex-col gap-4">
        <h2 id="today">
          Today
        </h2>
        {todayCount > 0 ? (
          children
        ) : (
          <EmptyState
            size="sm"
            title="Nothing is planned for today"
            action={
              <Link href="/bookings?tab=upcoming" className={buttonVariants({ variant: "outline" })}>
                See upcoming bookings
              </Link>
            }
          />
        )}
      </section>
    </>
  );
}

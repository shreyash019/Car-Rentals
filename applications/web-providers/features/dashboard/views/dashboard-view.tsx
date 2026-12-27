import type { ReactNode } from "react";
import Link from "next/link";
import { Alert, EmptyState, Price, StatCard, buttonVariants } from "@car-rentals/ui";
import type { DashboardState } from "../hooks/use-dashboard";

type DashboardViewProps = Omit<DashboardState, "status" | "today"> & {
  todayCount: number;
  /** Today's bookings. */
  children: ReactNode;
};

export function DashboardView({ alerts, cars, drivers, nextPayout, todayCount, children }: DashboardViewProps) {
  return (
    <>
      {alerts.length > 0 && (
        <section aria-label="Alerts" className="flex flex-col gap-3">
          {alerts.map(({ id, tone, title, message, link }) => (
            <Alert
              key={id}
              tone={tone}
              title={title}
              action={
                <Link href={link.href} className={buttonVariants({ size: "sm", variant: "outline" })}>
                  {link.label}
                </Link>
              }
            >
              {message}
            </Alert>
          ))}
        </section>
      )}
      <section aria-label="Numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings today" value={todayCount} />
        <StatCard label="Cars customers can book" value={`${cars.listed} of ${cars.all}`} />
        <StatCard label="Drivers online" value={`${drivers.online} of ${drivers.all}`} />
        <StatCard label="Next payout" value={nextPayout ? <Price amount={nextPayout.amount} /> : "Nothing yet"} hint={nextPayout && `On ${nextPayout.payDate}`} />
      </section>
      <section aria-labelledby="today" className="flex max-w-3xl flex-col gap-4">
        <h2 id="today" className="text-h3">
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

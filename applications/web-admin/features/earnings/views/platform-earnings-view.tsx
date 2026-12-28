import type { ReactNode } from "react";
import Link from "next/link";
import type { PlatformEarningsView as PlatformEarningsData } from "@car-rentals/core";
import { EmptyState } from "@car-rentals/ui";
import { PayeeTableView } from "@car-rentals/web-kit/views";

type PlatformEarningsViewProps = Pick<PlatformEarningsData, "fee" | "partners"> & {
  /** Numbers and charts. */
  children: ReactNode;
};

export function PlatformEarningsView({ fee, partners, children }: PlatformEarningsViewProps) {
  return (
    <>
      {children}
      <p className="text-muted-foreground">
        We keep {fee} of each price without tax. The rest goes to the partner every Monday, and partners pay their own drivers. See each payment under{" "}
        <Link href="/payments" className="link">
          Payments
        </Link>{" "}
        and each deposit under{" "}
        <Link href="/deposits" className="link">
          Deposits
        </Link>
        .
      </p>
      <section aria-labelledby="partners" className="flex flex-col gap-4">
        <h2 id="partners" className="text-h3">
          Payouts to partners
        </h2>
        {partners.length > 0 ? (
          <PayeeTableView caption="Payouts to partners" who="Partner" payees={partners} />
        ) : (
          <EmptyState size="sm" title="No partner has earned anything yet" description="A partner shows up here after the first finished booking." />
        )}
      </section>
    </>
  );
}

export const AllEarningsLink = () => (
  <Link href="/earnings" className="link text-small">
    See all earnings
  </Link>
);

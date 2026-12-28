import type { ReactNode } from "react";
import Link from "next/link";
import { ZoneLink, buttonVariants } from "@car-rentals/ui";

/** The one dark section of the page. */
export function PartnerBand({ photo }: { photo: ReactNode }) {
  return (
    <section aria-labelledby="earn" className="tone-deep">
      <div className="page-container section grid items-center gap-gutter lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-start gap-5">
          <h2 id="earn">Earn with your car</h2>
          <p className="max-w-md text-body-lg">List your cars, set your own prices and free days, and get paid every week.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ZoneLink zone="providers" href="/" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              List your cars
            </ZoneLink>
            <Link href="/login?next=%2Fproviders%2Fdashboard" className="font-medium underline underline-offset-4">
              Partner log in
            </Link>
          </div>
        </div>
        <div className="relative aspect-video overflow-hidden rounded-card lg:aspect-auto lg:h-72">{photo}</div>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/page-main";
import { HourlyOffers } from "@/features/hourly-booking";
import { HourlySearchBar, SearchBarSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Hourly, with a driver" };

export default function Page() {
  return (
    <PageMain title="Hourly, with a driver" intro="Keep a car and a driver for as long as you need them.">
      <Suspense fallback={<SearchBarSkeleton fields={4} />}>
        <HourlySearchBar />
      </Suspense>
      {/* One thing at a time on phones: no old price below a new search. */}
      <div className="max-lg:peer-data-editing:hidden">
        <Suspense>
          <HourlyOffers />
        </Suspense>
      </div>
    </PageMain>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { HourlyOffers } from "@/features/hourly-booking";
import { HourlySearchForm, SearchCard, SearchFormSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Hourly, with a driver" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Hourly, with a driver</h1>
      <p className="max-w-2xl text-muted-foreground">Tell us when you need the car and compare prices. Online booking opens soon.</p>
      <SearchCard>
        <Suspense fallback={<SearchFormSkeleton fields={4} />}>
          <HourlySearchForm />
        </Suspense>
      </SearchCard>
      <Suspense>
        <HourlyOffers />
      </Suspense>
    </main>
  );
}

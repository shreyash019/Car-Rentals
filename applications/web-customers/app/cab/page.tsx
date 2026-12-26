import type { Metadata } from "next";
import { Suspense } from "react";
import { CabOffers } from "@/features/cab-booking";
import { CabSearchForm, SearchCard, SearchFormSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Cab" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Cab</h1>
      <p className="max-w-2xl text-muted-foreground">Tell us where you are going and compare prices. Online booking opens soon.</p>
      <SearchCard>
        <Suspense fallback={<SearchFormSkeleton fields={2} />}>
          <CabSearchForm />
        </Suspense>
      </SearchCard>
      <Suspense>
        <CabOffers />
      </Suspense>
    </main>
  );
}

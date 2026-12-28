import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPageSkeleton } from "@/components/map-page";
import { CabOffers } from "@/features/cab-booking";
import { SearchFormSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Cab" };

export default function Page() {
  return (
    <main className="flex-1">
      <Suspense
        fallback={
          <MapPageSkeleton title="Where to?">
            <SearchFormSkeleton fields={2} />
          </MapPageSkeleton>
        }
      >
        <CabOffers />
      </Suspense>
    </main>
  );
}

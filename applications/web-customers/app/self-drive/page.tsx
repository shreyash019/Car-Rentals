import type { Metadata } from "next";
import { Suspense } from "react";
import { CarList, CarListSkeleton } from "@/features/self-drive";
import { SelfDriveSearchForm, SearchCard, SearchFormSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Self-drive" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Self-drive</h1>
      <p className="max-w-2xl text-muted-foreground">Choose your times and see which cars are free. Online booking opens soon.</p>
      <SearchCard>
        <Suspense fallback={<SearchFormSkeleton fields={3} />}>
          <SelfDriveSearchForm />
        </Suspense>
      </SearchCard>
      <Suspense fallback={<CarListSkeleton />}>
        <CarList />
      </Suspense>
    </main>
  );
}

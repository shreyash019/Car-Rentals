import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CarList, CarListSkeleton } from "@/features/self-drive";
import { SelfDriveSearchForm, SearchCard, SearchFormSkeleton } from "@/features/search";

export const metadata: Metadata = { title: "Self-drive" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Self-drive</h1>
      <p className="max-w-2xl text-muted-foreground">
        Collect a car at one of{" "}
        <Link href="/centres" className="link">
          our centres
        </Link>{" "}
        and drive it yourself. Choose your times to see which cars are free.
      </p>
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

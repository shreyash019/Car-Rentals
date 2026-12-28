import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageMain } from "@/components/page-main";
import { CarList, CarListSkeleton } from "@/features/self-drive";
import { SearchBarSkeleton, SelfDriveSearchBar } from "@/features/search";

export const metadata: Metadata = { title: "Self-drive" };

export default function Page() {
  return (
    <PageMain
      title="Self-drive"
      intro={
        <>
          Collect a car at one of{" "}
          <Link href="/centres" className="link">
            our centres
          </Link>{" "}
          and drive it yourself. Choose a pick-up and return time to see which cars are free.
        </>
      }
    >
      <Suspense fallback={<SearchBarSkeleton fields={3} />}>
        <SelfDriveSearchBar />
      </Suspense>
      <Suspense fallback={<CarListSkeleton />}>
        <CarList />
      </Suspense>
    </PageMain>
  );
}

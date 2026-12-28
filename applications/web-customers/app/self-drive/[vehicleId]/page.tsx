import type { Metadata } from "next";
import { Suspense } from "react";
import { CarDetails, CarDetailsSkeleton } from "@/features/self-drive";

export const metadata: Metadata = { title: "Car details" };

export default function Page({ params }: PageProps<"/self-drive/[vehicleId]">) {
  return (
    <main className="page-container flex-1 pt-4 lg:pt-6 lg:pb-section">
      <Suspense fallback={<CarDetailsSkeleton />}>{params.then(({ vehicleId }) => <CarDetails vehicleId={vehicleId} />)}</Suspense>
    </main>
  );
}

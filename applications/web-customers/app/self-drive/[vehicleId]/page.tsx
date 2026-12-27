import type { Metadata } from "next";
import { Suspense } from "react";
import { CarDetails, CarDetailsSkeleton } from "@/features/self-drive";

export const metadata: Metadata = { title: "Car details" };

export default function Page({ params }: PageProps<"/self-drive/[vehicleId]">) {
  return (
    <main className="page-container section stack flex-1">
      <Suspense fallback={<CarDetailsSkeleton />}>{params.then(({ vehicleId }) => <CarDetails vehicleId={vehicleId} />)}</Suspense>
    </main>
  );
}

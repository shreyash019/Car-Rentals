import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { CarDetails } from "@/features/vehicles";

export const metadata: Metadata = { title: "Car details" };

export default function Page({ params }: PageProps<"/vehicles/[vehicleId]">) {
  return (
    <>
      <h1>Car details</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ vehicleId }) => (
          <CarDetails vehicleId={vehicleId} />
        ))}
      </Suspense>
    </>
  );
}

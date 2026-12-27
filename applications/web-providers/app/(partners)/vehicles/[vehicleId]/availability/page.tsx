import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { CarCalendar } from "@/features/vehicles";

export const metadata: Metadata = { title: "Free and blocked days" };

export default function Page({ params }: PageProps<"/vehicles/[vehicleId]/availability">) {
  return (
    <>
      <h1>Free and blocked days</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ vehicleId }) => (
          <CarCalendar vehicleId={vehicleId} />
        ))}
      </Suspense>
    </>
  );
}

"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { CheckPanel } from "@/features/checks";
import { useDriver } from "../hooks/use-driver";
import { DriverDetailsView } from "../views/driver-details-view";
import { DriverForm } from "./driver-form";

export function DriverDetails({ driverId }: { driverId: string }) {
  const state = useDriver(driverId);
  if (state.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load this driver" {...state} />;
  // The papers hide while the details change, so nothing gets sent without them.
  if (state.isEditing) return <DriverForm driver={state.driver} onDone={state.onDone} />;
  return (
    <DriverDetailsView {...state}>
      <CheckPanel check={state.driver.check} />
    </DriverDetailsView>
  );
}

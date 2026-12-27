"use client";

import type { PartnerDriverView } from "@car-rentals/core";
import { useDriverForm } from "../hooks/use-driver-form";
import { DriverFormView } from "../views/driver-form-view";

/** Without `driver` it adds a new one. */
export function DriverForm({ driver, onDone }: { driver?: PartnerDriverView; onDone?: () => void }) {
  return <DriverFormView {...useDriverForm(driver, onDone)} />;
}

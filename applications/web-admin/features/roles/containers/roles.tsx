"use client";

import { PanelSkeleton, RolesView } from "@car-rentals/web-kit/views";
import { useRoles } from "../hooks/use-roles";

export function Roles() {
  const { isLoading, roles } = useRoles();
  // The order depends on the reader, so nothing moves after the user is known.
  return isLoading ? <PanelSkeleton panels={2} /> : <RolesView {...roles} />;
}

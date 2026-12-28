"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { BookingCards } from "@/features/bookings";
import { PartnerMoney } from "@/features/earnings";
import { useDashboard } from "../hooks/use-dashboard";
import { DashboardView } from "../views/dashboard-view";

export function Dashboard() {
  const dashboard = useDashboard();
  if (dashboard.status === "LOADING") return <PanelSkeleton panels={2} />;
  if (dashboard.status === "ERROR") return <LoadError title="We couldn't load your dashboard" {...dashboard} />;
  const { today, ...view } = dashboard;
  return (
    <DashboardView {...view} todayCount={today.length} money={<PartnerMoney />}>
      <BookingCards bookings={today} titleAs="h3" />
    </DashboardView>
  );
}

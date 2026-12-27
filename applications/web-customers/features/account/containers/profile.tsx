"use client";

import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { useProfile } from "../hooks/use-profile";
import { ProfileView } from "../views/profile-view";

export function Profile() {
  const profile = useProfile();
  if (profile.status === "LOADING") return <PanelSkeleton />;
  return <ProfileView {...profile} />;
}

"use client";

import { SectionSkeleton } from "@/components/section-skeleton";
import { useProfile } from "../hooks/use-profile";
import { ProfileView } from "../views/profile-view";

export function Profile() {
  const profile = useProfile();
  if (profile.status === "LOADING") return <SectionSkeleton />;
  return <ProfileView {...profile} />;
}

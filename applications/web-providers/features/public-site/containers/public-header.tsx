"use client";

import { useSession } from "@/features/auth";
import { PublicHeaderView } from "../views/public-header-view";

export function PublicHeader() {
  const { user } = useSession();
  return <PublicHeaderView isLoggedIn={user?.role === "PARTNER"} />;
}

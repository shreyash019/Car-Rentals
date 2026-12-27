"use client";

import { toHomeHref, useSession } from "@/features/auth";
import { PublicHeaderView } from "../views/public-header-view";

export function PublicHeader() {
  const { user } = useSession();
  return <PublicHeaderView homeHref={toHomeHref(user?.role)} />;
}

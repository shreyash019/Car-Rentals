"use client";

import { usePublicHeader } from "../hooks/use-public-header";
import { PublicHeaderView } from "../views/public-header-view";

export function PublicHeader() {
  return <PublicHeaderView {...usePublicHeader()} />;
}

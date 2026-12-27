"use client";

import { usePathname } from "next/navigation";
import { SideNav } from "@car-rentals/ui";
import { ACCOUNT_ITEMS } from "../hooks/account-items";

export function AccountNav() {
  return <SideNav label="Your account" sections={[{ items: ACCOUNT_ITEMS }]} currentHref={usePathname()} />;
}

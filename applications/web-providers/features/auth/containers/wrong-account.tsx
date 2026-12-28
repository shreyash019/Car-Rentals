"use client";

import { usePathname } from "next/navigation";
import { toLoginHref } from "@car-rentals/web-kit";
import { WrongAccountView } from "@car-rentals/web-kit/views";
import { useWrongAccount } from "../hooks/use-session";

/** For people who are logged in, but with an account of another role. `pagesFor`: e.g. "drivers". */
export function WrongAccount({ pagesFor }: { pagesFor: string }) {
  const account = useWrongAccount(toLoginHref("providers", usePathname()));
  return account && <WrongAccountView pagesFor={pagesFor} {...account} />;
}

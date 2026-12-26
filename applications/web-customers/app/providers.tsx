"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { UIProvider } from "@car-rentals/ui";

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  // No useHref: this app is served at "/", so its links need no basePath.
  return <UIProvider navigate={router.push}>{children}</UIProvider>;
}

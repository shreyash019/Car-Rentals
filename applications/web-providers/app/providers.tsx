"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { DemoPanel } from "@car-rentals/demo-panel";
import { UIProvider } from "@car-rentals/ui";

/** Tries again only when that can help, e.g. after a lost connection. */
const shouldRetry = (failures: number, error: Error) => failures < 2 && toUserError(error).canRetry;

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient({
        // "always": without internet, show an error with a retry instead of loading forever.
        defaultOptions: { queries: { retry: shouldRetry, networkMode: "always" }, mutations: { networkMode: "always" } },
      }));
  const refreshData = useCallback(() => void queryClient.invalidateQueries(), [queryClient]);

  // Drivers have a bar at the bottom of the screen, so messages come from the top.
  // useHref adds this zone's basePath, so "open in new tab" on menu links works.
  return (
    <QueryClientProvider client={queryClient}>
      <UIProvider navigate={router.push} useHref={(href) => `/providers${href}`} toaster={{ position: "top-right" }}>
        {children}
        <DemoPanel onDataChange={refreshData} />
      </UIProvider>
    </QueryClientProvider>
  );
}

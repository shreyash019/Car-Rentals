"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DemoPanel } from "@car-rentals/demo-panel";
import { UIProvider } from "@car-rentals/ui";

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => new QueryClient());
  const refreshData = useCallback(() => void queryClient.invalidateQueries(), [queryClient]);

  // No useHref: this app is served at "/", so its links need no basePath.
  return (
    <QueryClientProvider client={queryClient}>
      <UIProvider navigate={router.push}>
        <DemoPanel onDataChange={refreshData} />
        {children}
      </UIProvider>
    </QueryClientProvider>
  );
}

import type { ReactElement } from "react";
import { UIProvider } from "@car-rentals/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { goTo } from "./navigation";

/** Shows a container at an address, with the providers it needs. */
export function renderAt(href: string, ui: ReactElement) {
  goTo(href);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <UIProvider>{ui}</UIProvider>
    </QueryClientProvider>,
  );
}

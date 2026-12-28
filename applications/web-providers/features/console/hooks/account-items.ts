import { site } from "@car-rentals/web-kit";

/** Menu under the person's name. `own`: a page of this area, left out while it is closed. */
export const toAccountItems = (own: { href: string; label: string } | false) => [
  ...(own ? [own] : []),
  { label: "Customer site", onAction: () => site.open("/") },
];

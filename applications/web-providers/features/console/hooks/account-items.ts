import { site } from "@car-rentals/web-kit";

/** Menu under the person's name. `own`: pages of this area, none while it is closed. */
export const toAccountItems = (own: { href: string; label: string }[]) => [
  ...own,
  { label: "Customer site", onAction: () => site.open("/") },
];

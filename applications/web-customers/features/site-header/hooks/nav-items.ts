import { PARTNER_LOGINS, TRAVEL_LINKS } from "@/lib/site-links";

const MORE_LINKS = [
  { href: "/offers", label: "Offers" },
  { href: "/help", label: "Help" },
];

/** Main pages. The other pages are in the footer. */
export const NAV = { travel: TRAVEL_LINKS, more: MORE_LINKS, logins: PARTNER_LOGINS };

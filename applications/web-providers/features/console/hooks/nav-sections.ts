/** The page that says who does what. Everyone may read it. */
export const ROLES_PAGE = { href: "/roles", label: "Who does what" };

/** Every page of a partner, in menu order. */
export const NAV_SECTIONS = [
  { items: [{ href: "/dashboard", label: "Dashboard" }] },
  { title: "Work", items: [{ href: "/bookings", label: "Bookings" }, { href: "/earnings", label: "Earnings" }] },
  { title: "Fleet", items: [{ href: "/vehicles", label: "Cars" }, { href: "/drivers", label: "Drivers" }] },
  { title: "Business", items: [{ href: "/documents", label: "Papers" }, { href: "/settings", label: "Settings" }, ROLES_PAGE] },
];

/** Every page of a driver. The labels are short, because on a phone they share one bar. */
export const DRIVER_SECTIONS = [
  {
    items: [
      { href: "/driver", label: "Home" },
      { href: "/driver/trips", label: "Trips" },
      { href: "/driver/earnings", label: "Earnings" },
      { href: "/driver/documents", label: "Licence" },
    ],
  },
];

import { DESK_PATH, ROLES_PATH } from "@/lib/links";

const ROLES_PAGE = { href: ROLES_PATH, label: "Who does what" };

/** The menu of centre staff. */
export const DESK_SECTIONS = [{ items: [{ href: DESK_PATH, label: "Centre desk" }, ROLES_PAGE] }];

/** Every page of an admin, in menu order. */
export const NAV_SECTIONS = [
  { items: [{ href: "/", label: "Overview" }, { href: "/partners/verify", label: "Checks" }, { href: "/support", label: "Problems" }] },
  { title: "Work", items: [{ href: "/bookings", label: "Bookings" }, { href: "/earnings", label: "Earnings" }, { href: "/payments", label: "Payments" }, { href: "/deposits", label: "Deposits" }] },
  {
    title: "People and cars",
    items: [
      { href: "/partners/accounts", label: "Partners" },
      { href: "/drivers", label: "Drivers" },
      { href: "/vehicles", label: "Cars" },
      { href: "/customers", label: "Customers" },
    ],
  },
  {
    title: "Settings and records",
    items: [{ href: "/pricing", label: "Prices" }, { href: "/offers", label: "Offers" }, { href: "/centres", label: "Centres" }, { href: "/audit", label: "History" }, ROLES_PAGE],
  },
];

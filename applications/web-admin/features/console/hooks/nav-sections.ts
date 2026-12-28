import { DESK_PATH } from "@/lib/links";

/** The only page in the menu of centre staff. */
export const DESK_SECTIONS = [{ items: [{ href: DESK_PATH, label: "Centre desk" }] }];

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
  { title: "Settings", items: [{ href: "/pricing", label: "Prices" }, { href: "/offers", label: "Offers" }, { href: "/centres", label: "Centres" }] },
  { title: "Records", items: [{ href: "/audit", label: "History" }] },
];

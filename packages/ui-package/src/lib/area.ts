/** Parts of the product with their own color: partner indigo, driver gold, admin green, centre staff sky. Customers have brand blue. */
export type Area = "partner" | "driver" | "admin" | "centre";

export const AREA_CLASS: Record<Area, string> = {
  partner: "area-partner",
  driver: "area-driver",
  admin: "area-admin",
  centre: "area-centre",
};

/** Color of the whole header. */
export const BAR_CLASS: Record<Area | "customer", string> = {
  customer: "bar-customer",
  partner: "bar-partner",
  driver: "bar-driver",
  admin: "bar-admin",
  centre: "bar-centre",
};

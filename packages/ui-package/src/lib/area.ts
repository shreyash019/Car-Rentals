/** Parts of the product with their own color: partner indigo, driver gold, admin navy, centre staff sky. Customers have brand blue. */
export type Area = "partner" | "driver" | "admin" | "centre";

export const AREA_CLASS: Record<Area, string> = {
  partner: "area-partner",
  driver: "area-driver",
  admin: "area-admin",
  centre: "area-centre",
};

import type { Booking, User } from "@car-rentals/contracts";
import { requireUser, type RequestContext } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import { findBooking } from "../lifecycle";

export function canSee(db: Database, user: User, booking: Booking): boolean {
  switch (user.role) {
    case "CUSTOMER":
      return booking.customerId === user.id;
    case "PARTNER":
      return db.vehicles.some((v) => v.id === booking.vehicleId && v.partnerId === user.partnerId);
    case "DRIVER":
      return booking.mode !== "SELF_DRIVE" && booking.driverId === user.driverId;
    case "CENTRE_STAFF":
      return booking.mode === "SELF_DRIVE" && booking.centreId === user.centreId;
    case "ADMIN":
      return true;
  }
}

/** A booking the user may not see looks the same as one that doesn't exist. */
export function findVisible(ctx: RequestContext, bookingId: string): Booking {
  const user = requireUser(ctx);
  const { db } = ctx;
  const booking = findBooking(db, bookingId);
  return canSee(db, user, booking) ? booking : fail("NOT_FOUND", `No booking ${bookingId}`);
}

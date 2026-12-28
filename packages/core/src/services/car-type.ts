import type { Booking, VehicleType } from "@car-rentals/contracts";
import type { FleetGateway } from "../gateways";

/** A self-drive booking knows only which car it is. The type is for the drawing, so a page still works without it. */
export async function findCarType(booking: Booking, fleet: Pick<FleetGateway, "getVehicle">): Promise<VehicleType | undefined> {
  if (booking.mode !== "SELF_DRIVE") return booking.vehicleType;
  try {
    return (await fleet.getVehicle(booking.vehicleId)).type;
  } catch {
    return undefined;
  }
}

/** The same for a list of bookings, with one request for all cars. */
export async function loadCarTypes(fleet: Pick<FleetGateway, "searchVehicles">): Promise<(booking: Booking) => VehicleType | undefined> {
  const types = new Map<string, VehicleType>();
  try {
    for (const { id, type } of await fleet.searchVehicles({})) types.set(id, type);
  } catch {
    // The list then shows no drawing for self-drive.
  }
  return (booking) => (booking.mode === "SELF_DRIVE" ? types.get(booking.vehicleId) : booking.vehicleType);
}

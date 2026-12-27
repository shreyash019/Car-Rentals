import { DriverPositionSchema, IdSchema, TripLocationSchema } from "@car-rentals/contracts";
import { GatewayError, type TrackingGateway } from "@car-rentals/core";
import type { Backend } from "../backend";
import { loadRoads } from "../routes";
import { locateCar, reportPosition } from "../tracking";
import { findVisible } from "./visible";

/** How often the phone of the driver sends its place. */
const POSITION_MS = 4000;

const id = (value: string) => ({ schema: IdSchema, value });

/** A simulated driver. Nothing here is real GPS. */
export function createTrackingGateway(backend: Backend): TrackingGateway {
  async function getPosition(bookingId: string) {
    await loadRoads();
    return backend.request(id(bookingId), DriverPositionSchema.nullable(), (input, ctx) => reportPosition(ctx.db, findVisible(ctx, input), ctx.now));
  }

  return {
    async getLocation(bookingId) {
      await loadRoads();
      return backend.request(id(bookingId), TripLocationSchema.nullable(), (input, ctx) => locateCar(ctx.db, findVisible(ctx, input), ctx.now));
    },
    subscribe(bookingId, onUpdate, onError) {
      let isActive = true;
      let lastSequence = -1;

      function stop() {
        isActive = false;
        clearInterval(timer);
      }
      async function send() {
        const result = await getPosition(bookingId).catch((error: unknown) => {
          if (error instanceof GatewayError) return error;
          throw error;
        });
        if (!isActive) return;
        if (result instanceof GatewayError) {
          // Asking again won't help, for example when the booking belongs to someone else.
          if (!result.details.retryable) stop();
          onError(result);
        } else if (result && result.sequence > lastSequence) {
          lastSequence = result.sequence;
          onUpdate(result);
        }
      }

      const timer = setInterval(() => void send(), POSITION_MS);
      void send();
      return stop;
    },
  };
}

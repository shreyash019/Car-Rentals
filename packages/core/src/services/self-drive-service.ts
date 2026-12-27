import type { SelfDriveSearch } from "../forms/search";
import type { FleetGateway, SelfDriveGateway } from "../gateways";
import { toCarFacts, toCarView, toTakenDays, type CarView, type TakenDays } from "../mappers/cars";
import { toCentreView, type CentreView } from "../mappers/centre";
import { formatRange, formatTime, localToUtc, utcToLocal } from "../mappers/date";
import { toDepositNote } from "../mappers/deposit";
import type { Fact } from "../mappers/facts";
import { toPriceView, type PriceView } from "../mappers/price";

export type CarDetailsView = Omit<CarView, "centre"> & {
  facts: Fact[];
  images: { src: string; alt: string }[];
  centre: CentreView;
  taken: TakenDays[];
  /** Today in the city, e.g. "2027-01-12". */
  today: string;
};

export type SelfDriveOfferView = {
  quoteId: string;
  when: string;
  price: PriceView;
  depositNote: string;
  /** e.g. "10:42 am". */
  validUntil: string;
};

export function createSelfDriveService(fleet: FleetGateway, selfDrive: SelfDriveGateway, now: () => Date) {
  return {
    async getCar(vehicleId: string): Promise<CarDetailsView> {
      const [vehicle, busyTimes] = await Promise.all([fleet.getVehicle(vehicleId), fleet.getBusyTimes(vehicleId)]);
      const centre = await fleet.getCentre(vehicle.centreId);
      return {
        ...toCarView(vehicle, centre.name),
        facts: toCarFacts(vehicle),
        images: vehicle.imageUrls.map((src, i) => ({ src, alt: `${vehicle.name}, photo ${i + 1}` })),
        centre: toCentreView(centre),
        taken: busyTimes.map(toTakenDays),
        today: utcToLocal(now().toISOString()).slice(0, 10),
      };
    },
    /** Price for one car and time. null when the start has already passed. */
    async getOffer(vehicleId: string, { start, end }: SelfDriveSearch): Promise<SelfDriveOfferView | null> {
      const range = { start: localToUtc(start), end: localToUtc(end) };
      if (Date.parse(range.start) < now().getTime()) return null;
      const quote = await selfDrive.getQuote({ vehicleId, range });
      return {
        quoteId: quote.id,
        when: formatRange(range),
        price: toPriceView(quote.price),
        depositNote: toDepositNote(quote.depositPaise, quote.depositDeductionPaise, quote.returnFees),
        validUntil: formatTime(quote.expiresAt),
      };
    },
    /** Keeps the car for a few minutes, so the customer can pay. One price can be booked once, so the key comes from it. */
    async book(quoteId: string): Promise<{ bookingId: string }> {
      const { id } = await selfDrive.createBooking({ quoteId }, `book-${quoteId}`);
      return { bookingId: id };
    },
  };
}
export type SelfDriveService = ReturnType<typeof createSelfDriveService>;

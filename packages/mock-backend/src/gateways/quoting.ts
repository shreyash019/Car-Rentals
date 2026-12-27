import {
  CabBookingSchema,
  CabQuoteRequestSchema,
  CabQuoteSchema,
  CreateBookingSchema,
  ExtendBookingSchema,
  ExtensionSchema,
  HourlyBookingSchema,
  HourlyQuoteRequestSchema,
  HourlyQuoteSchema,
  IdSchema,
  SelfDriveBookingSchema,
  SelfDriveQuoteRequestSchema,
  SelfDriveQuoteSchema,
  VehicleTypeSchema,
  type CabQuote,
  type HourlyBooking,
  type HourlyQuote,
  type Quote,
  type TimeRange,
  type VehicleType,
} from "@car-rentals/contracts";
import type { CabGateway, HourlyGateway, SelfDriveGateway } from "@car-rentals/core";
import { z } from "zod";
import { isListed, isVehicleFree } from "../availability";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import { planExtension } from "../hourly";
import { findBooking, nextId, saveBooking, startDriverSearch } from "../lifecycle";
import { isOpenFor } from "../self-drive";
import { priceCab, priceHourly, priceSelfDrive, roadDistanceKm } from "../pricing";
import { ETA_MINUTES, tripMinutes } from "../tracking";
import { moveBooking } from "../transitions";
import { findVisible } from "./visible";

const MINUTE_MS = 60_000;
const QUOTE_MINUTES = 10;
const HOLD_MINUTES = 10;

const later = (from: Date, ms: number) => new Date(from.getTime() + ms).toISOString();

const quoteBase = ({ db, now }: RequestContext) => ({ id: nextId(db, "quote"), expiresAt: later(now, QUOTE_MINUTES * MINUTE_MS) });

function requireCustomer(ctx: RequestContext) {
  const user = requireUser(ctx);
  if (user.role !== "CUSTOMER") fail("FORBIDDEN", "Only customers can book");
  return user;
}

function assertFuture(range: TimeRange, now: Date) {
  if (Date.parse(range.start) < now.getTime()) fail("VALIDATION_FAILED", "The start time is in the past");
}

function findQuote<M extends Quote["mode"]>({ db, now }: RequestContext, quoteId: string, mode: M): Extract<Quote, { mode: M }> {
  const quote = db.quotes.find((q): q is Extract<Quote, { mode: M }> => q.id === quoteId && q.mode === mode);
  if (!quote) return fail("NOT_FOUND", `No quote ${quoteId}`);
  if (Date.parse(quote.expiresAt) <= now.getTime()) fail("QUOTE_EXPIRED", "This quote has expired");
  return quote;
}

/** For a trip with a driver. Partners use only their own drivers, so a car without one is no help. */
const freeVehicle = (db: Database, type: VehicleType, range: TimeRange) =>
  db.vehicles.find((v) => v.type === type && db.drivers.some((d) => d.partnerId === v.partnerId && d.state === "APPROVED") && isListed(db, v) && isVehicleFree(db, v.id, range));

const createInput = (value: unknown) => ({ schema: CreateBookingSchema, value });

export function createCabGateway(backend: Backend): CabGateway {
  return {
    getQuotes: (request) =>
      backend.request({ schema: CabQuoteRequestSchema, value: request }, z.array(CabQuoteSchema), (input, ctx) => {
        const distanceKm = roadDistanceKm(input.pickup, input.drop);
        const quotes = VehicleTypeSchema.options.map(
          (vehicleType): CabQuote => ({
            ...quoteBase(ctx),
            mode: "CAB",
            request: input,
            vehicleType,
            distanceKm,
            etaMinutes: ETA_MINUTES[vehicleType],
            price: priceCab(ctx.db.rates, vehicleType, distanceKm),
          }),
        );
        ctx.db.quotes.push(...quotes);
        return quotes;
      }),

    getQuote: (quoteId) =>
      backend.request({ schema: IdSchema, value: quoteId }, CabQuoteSchema, (id, ctx) => findQuote(ctx, id, "CAB")),

    createBooking: (input, key) =>
      backend.request(createInput(input), CabBookingSchema, ({ quoteId }, ctx) => {
        const { db, now, at } = ctx;
        const id = once(db, key, `book-cab:${quoteId}`, () => {
          const customer = requireCustomer(ctx);
          const quote = findQuote(ctx, quoteId, "CAB");
          const tripMs = (tripMinutes(quote.distanceKm) + quote.etaMinutes) * MINUTE_MS;
          const booking = moveBooking(
            {
              id: nextId(db, "booking"),
              customerId: customer.id,
              mode: "CAB",
              state: "REQUESTED",
              timeline: [{ state: "REQUESTED", at }],
              price: quote.price,
              range: { start: at, end: later(now, tripMs) },
              pickup: quote.request.pickup,
              drop: quote.request.drop,
              distanceKm: quote.distanceKm,
              vehicleType: quote.vehicleType,
              createdAt: at,
            },
            "SEARCHING_DRIVER",
            at,
          );
          db.bookings.push(booking);
          startDriverSearch(db, booking.id, now);
          return booking.id;
        });
        return CabBookingSchema.parse(findBooking(db, id));
      }),
  };
}

function findHourly(ctx: RequestContext, bookingId: string): HourlyBooking {
  requireCustomer(ctx);
  const booking = findVisible(ctx, bookingId);
  return booking.mode === "HOURLY" ? booking : fail("INVALID_STATE", "Only hourly bookings can be extended");
}

export function createHourlyGateway(backend: Backend): HourlyGateway {
  return {
    getQuotes: (request) =>
      backend.request({ schema: HourlyQuoteRequestSchema, value: request }, z.array(HourlyQuoteSchema), (input, ctx) => {
        assertFuture(input.range, ctx.now);
        const quotes = VehicleTypeSchema.options
          .filter((type) => freeVehicle(ctx.db, type, input.range))
          .map(
            (vehicleType): HourlyQuote => ({
              ...quoteBase(ctx),
              mode: "HOURLY",
              request: input,
              vehicleType,
              price: priceHourly(ctx.db.rates, vehicleType, input.expectedKm, input.range),
            }),
          );
        ctx.db.quotes.push(...quotes);
        return quotes;
      }),

    createBooking: (input, key) =>
      backend.request(createInput(input), HourlyBookingSchema, ({ quoteId }, ctx) => {
        const { db, now, at } = ctx;
        const id = once(db, key, `book-hourly:${quoteId}`, () => {
          const customer = requireCustomer(ctx);
          const quote = findQuote(ctx, quoteId, "HOURLY");
          const vehicle =
            freeVehicle(db, quote.vehicleType, quote.request.range) ?? fail("VEHICLE_UNAVAILABLE", "No car of this type is free");
          const bookingId = nextId(db, "booking");
          db.bookings.push({
            id: bookingId,
            customerId: customer.id,
            mode: "HOURLY",
            state: "PENDING_PAYMENT",
            timeline: [{ state: "PENDING_PAYMENT", at }],
            price: quote.price,
            range: quote.request.range,
            pickup: quote.request.pickup,
            expectedKm: quote.request.expectedKm,
            vehicleType: quote.vehicleType,
            vehicleId: vehicle.id,
            holdExpiresAt: later(now, HOLD_MINUTES * MINUTE_MS),
            createdAt: at,
          });
          return bookingId;
        });
        return HourlyBookingSchema.parse(findBooking(db, id));
      }),

    previewExtension: (bookingId, input) =>
      backend.request({ schema: ExtendBookingSchema, value: input }, ExtensionSchema, ({ end }, ctx) =>
        planExtension(ctx.db, findHourly(ctx, bookingId), end),
      ),

    extendBooking: (bookingId, input, key) =>
      backend.request({ schema: ExtendBookingSchema, value: input }, HourlyBookingSchema, ({ end }, ctx) => {
        const booking = findHourly(ctx, bookingId);
        once(ctx.db, key, `extend:${bookingId}:${end}`, () => {
          const { price } = planExtension(ctx.db, booking, end);
          return saveBooking(ctx.db, { ...booking, price, range: { ...booking.range, end } }).id;
        });
        return HourlyBookingSchema.parse(findBooking(ctx.db, bookingId));
      }),
  };
}

export function createSelfDriveGateway(backend: Backend): SelfDriveGateway {
  const bookableVehicle = (db: Database, vehicleId: string, range: TimeRange) => {
    const vehicle = db.vehicles.find((v) => v.id === vehicleId && isListed(db, v)) ?? fail("NOT_FOUND", `No vehicle ${vehicleId}`);
    if (!isVehicleFree(db, vehicle.id, range)) fail("VEHICLE_UNAVAILABLE", "This car is taken for these dates");
    const centre = db.centres.find((c) => c.id === vehicle.centreId) ?? fail("NOT_FOUND", `No centre ${vehicle.centreId}`);
    if (!isOpenFor(centre, range)) fail("CENTRE_CLOSED", "The centre is closed at the start or at the end");
    return vehicle;
  };

  return {
    getQuote: (request) =>
      backend.request({ schema: SelfDriveQuoteRequestSchema, value: request }, SelfDriveQuoteSchema, (input, ctx) => {
        assertFuture(input.range, ctx.now);
        const vehicle = bookableVehicle(ctx.db, input.vehicleId, input.range);
        const quote = {
          ...quoteBase(ctx),
          mode: "SELF_DRIVE" as const,
          request: input,
          ...priceSelfDrive(ctx.db.rates, vehicle.dailyRatePaise, input.range),
        };
        ctx.db.quotes.push(quote);
        return quote;
      }),

    createBooking: (input, key) =>
      backend.request(createInput(input), SelfDriveBookingSchema, ({ quoteId }, ctx) => {
        const { db, now, at } = ctx;
        const id = once(db, key, `book-self-drive:${quoteId}`, () => {
          const customer = requireCustomer(ctx);
          if (customer.licenceState !== "APPROVED") fail("LICENCE_NOT_APPROVED", "The driving licence is not approved");
          const quote = findQuote(ctx, quoteId, "SELF_DRIVE");
          const vehicle = bookableVehicle(db, quote.request.vehicleId, quote.request.range);
          const bookingId = nextId(db, "booking");
          const depositId = nextId(db, "deposit");
          db.deposits.push({
            id: depositId,
            bookingId,
            state: "NOT_PAID",
            amountPaise: quote.depositPaise,
            deductionPaise: quote.depositDeductionPaise,
            extraCharges: [],
            extraChargesPaise: 0,
            refundedPaise: 0,
            updatedAt: at,
          });
          db.bookings.push({
            id: bookingId,
            customerId: customer.id,
            mode: "SELF_DRIVE",
            state: "PENDING_PAYMENT",
            timeline: [{ state: "PENDING_PAYMENT", at }],
            price: quote.price,
            range: quote.request.range,
            centreId: vehicle.centreId,
            vehicleId: vehicle.id,
            depositId,
            holdExpiresAt: later(now, HOLD_MINUTES * MINUTE_MS),
            createdAt: at,
          });
          return bookingId;
        });
        return SelfDriveBookingSchema.parse(findBooking(db, id));
      }),
  };
}

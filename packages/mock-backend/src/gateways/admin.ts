import {
  AdminBookingDetailsSchema,
  AdminBookingSchema,
  AdminCheckSchema,
  AdminCustomerSchema,
  AdminDepositSchema,
  AdminDriverSchema,
  AdminPartnerSchema,
  AdminPaymentSchema,
  AdminVehicleSchema,
  AuditEntrySchema,
  CancelForCustomerSchema,
  CentreInputSchema,
  CentreSchema,
  DecideCheckSchema,
  IdSchema,
  OfferInputSchema,
  OfferSchema,
  PlatformEarningsSchema,
  RatesSchema,
  SaveRatesSchema,
  SetBlockedSchema,
  type AdminCheck,
  type AuditSubject,
  type Booking,
  type CheckState,
  type Customer,
  type Driver,
  type Partner,
  type SetBlocked,
  type Vehicle,
} from "@car-rentals/contracts";
import type { AdminAuditGateway, AdminBookingGateway, AdminCheckGateway, AdminPeopleGateway, AdminSettingsGateway } from "@car-rentals/core";
import { z } from "zod";
import { findChanges, requireAdmin, writeAudit } from "../audit";
import { once, type Backend } from "../backend";
import { documentsOf, isWaiting, reviewCheck } from "../checks";
import type { Database } from "../database";
import { toPlatformEarnings } from "../earnings";
import { fail } from "../errors";
import { findLicence, reviewLicence } from "../licence";
import { cancelBooking, findBooking, findDeposit, nextId, saveBooking, setOffline } from "../lifecycle";
import { toDetails, withoutCode } from "./records";

const nothing = { schema: z.undefined(), value: undefined };
const Done = z.undefined();
const id = (value: string) => ({ schema: IdSchema, value });

const newestFirst = <T>(items: T[]) => [...items].reverse();
const byTime = <T>(items: T[], timeOf: (item: T) => string) => [...items].sort((a, b) => Date.parse(timeOf(b)) - Date.parse(timeOf(a)));

const customersOf = (db: Database) => db.users.filter((u): u is Customer => u.role === "CUSTOMER");

function find<T extends { id: string }>(items: T[], itemId: string): T {
  return items.find((i) => i.id === itemId) ?? fail("NOT_FOUND", `Nothing with ID ${itemId}`);
}

// --- What an admin sees ---

const partnerName = (db: Database, partnerId: string) => find(db.partners, partnerId).name;

const toPartner = (db: Database, partner: Partner) => ({
  partner,
  documents: documentsOf(db, { type: "PARTNER", id: partner.id }),
  vehicleCount: db.vehicles.filter((v) => v.partnerId === partner.id).length,
  driverCount: db.drivers.filter((d) => d.partnerId === partner.id).length,
});

const toDriver = (db: Database, driver: Driver) => ({
  driver,
  partnerName: partnerName(db, driver.partnerId),
  documents: documentsOf(db, { type: "DRIVER", id: driver.id }),
});

const toVehicle = (db: Database, vehicle: Vehicle) => ({
  vehicle,
  partnerName: partnerName(db, vehicle.partnerId),
  centreName: find(db.centres, vehicle.centreId).name,
  documents: documentsOf(db, { type: "VEHICLE", id: vehicle.id }),
});

const toCustomer = (db: Database, customer: Customer) => {
  const licence = findLicence(db, customer.id);
  return { customer, bookingCount: db.bookings.filter((b) => b.customerId === customer.id).length, documents: licence ? [licence] : [] };
};

// --- Checks ---

function findCheck(db: Database, checkId: string): { check: AdminCheck; state: CheckState; name: string } | undefined {
  const withTime = <C extends Pick<AdminCheck, "documents">>(check: C) => ({ ...check, sentAt: byTime(check.documents, (d) => d.updatedAt)[0]?.updatedAt });
  const partner = db.partners.find((p) => p.id === checkId);
  if (partner) return { state: partner.state, name: partner.name, check: withTime({ type: "PARTNER", id: checkId, ...toPartner(db, partner) }) };
  const driver = db.drivers.find((d) => d.id === checkId);
  if (driver) return { state: driver.state, name: driver.name, check: withTime({ type: "DRIVER", id: checkId, ...toDriver(db, driver) }) };
  const vehicle = db.vehicles.find((v) => v.id === checkId);
  if (vehicle) return { state: vehicle.state, name: `${vehicle.name}, ${vehicle.plate}`, check: withTime({ type: "VEHICLE", id: checkId, ...toVehicle(db, vehicle) }) };
  const customer = customersOf(db).find((c) => c.id === checkId);
  if (customer) return { state: customer.licenceState, name: customer.name, check: withTime({ type: "CUSTOMER", id: checkId, ...toCustomer(db, customer) }) };
  return undefined;
}

/** Something that was never sent looks as if it didn't exist. */
function sentCheck(db: Database, checkId: string) {
  const found = findCheck(db, checkId);
  return found && found.state !== "DRAFT" ? found : fail("NOT_FOUND", `Nothing to check with ID ${checkId}`);
}

export function createAdminCheckGateway(backend: Backend): AdminCheckGateway {
  return {
    listChecks: () =>
      backend.request(nothing, z.array(AdminCheckSchema), (_, ctx) => {
        requireAdmin(ctx);
        const { db } = ctx;
        const waiting = [...db.partners, ...db.drivers, ...db.vehicles, ...customersOf(db)].flatMap((item) => {
          const found = findCheck(db, item.id);
          return found && isWaiting(found.state) ? [found.check] : [];
        });
        return byTime(waiting, (c) => c.sentAt ?? ctx.at).reverse();
      }),
    getCheck: (checkId) =>
      backend.request(id(checkId), AdminCheckSchema, (input, ctx) => {
        requireAdmin(ctx);
        return sentCheck(ctx.db, input).check;
      }),
    decide: (checkId, input) =>
      backend.request({ schema: DecideCheckSchema, value: input }, AdminCheckSchema, (decision, ctx) => {
        requireAdmin(ctx);
        const { db, at } = ctx;
        const { check, state, name } = sentCheck(db, checkId);
        // Sent twice: the first answer counts.
        if (state === (decision.isApproved ? "APPROVED" : "REJECTED")) return check;
        const reason = decision.isApproved ? undefined : decision.reason;
        if (check.type === "CUSTOMER") reviewLicence(db, checkId, decision.isApproved, at, reason);
        else reviewCheck(db, { type: check.type, id: checkId }, decision.isApproved, at, reason);
        writeAudit(ctx, decision.isApproved ? "CHECK_APPROVED" : "CHECK_REJECTED", { type: check.type, id: checkId, name }, { reason });
        return sentCheck(db, checkId).check;
      }),
  };
}

// --- People and cars ---

function findPerson(db: Database, { type, id: personId }: SetBlocked["subject"]) {
  if (type === "PARTNER") return find(db.partners, personId);
  if (type === "DRIVER") return find(db.drivers, personId);
  return find(customersOf(db), personId);
}

export function createAdminPeopleGateway(backend: Backend): AdminPeopleGateway {
  /** One list and one item of it, for admins only. */
  const reader = <T extends { id: string }, O>(schema: z.ZodType<O>, itemsOf: (db: Database) => T[], toOutput: (db: Database, item: T) => O) => ({
    list: () =>
      backend.request(nothing, z.array(schema), (_, ctx) => {
        requireAdmin(ctx);
        return newestFirst(itemsOf(ctx.db)).map((item) => toOutput(ctx.db, item));
      }),
    get: (itemId: string) =>
      backend.request(id(itemId), schema, (input, ctx) => {
        requireAdmin(ctx);
        return toOutput(ctx.db, find(itemsOf(ctx.db), input));
      }),
  });
  const partners = reader(AdminPartnerSchema, (db) => db.partners, toPartner);
  const drivers = reader(AdminDriverSchema, (db) => db.drivers, toDriver);
  const vehicles = reader(AdminVehicleSchema, (db) => db.vehicles, toVehicle);
  const customers = reader(AdminCustomerSchema, customersOf, toCustomer);

  return {
    listPartners: partners.list,
    getPartner: partners.get,
    listDrivers: drivers.list,
    getDriver: drivers.get,
    listVehicles: vehicles.list,
    getVehicle: vehicles.get,
    listCustomers: customers.list,
    getCustomer: customers.get,
    setBlocked: (input) =>
      backend.request({ schema: SetBlockedSchema, value: input }, Done, ({ subject, reason }, ctx) => {
        requireAdmin(ctx);
        const person = findPerson(ctx.db, subject);
        const blockedReason = reason ?? undefined;
        if (person.blockedReason === blockedReason) return;
        person.blockedReason = blockedReason;
        if (blockedReason && subject.type === "DRIVER") setOffline(ctx.db, subject.id, ctx.now);
        writeAudit(ctx, blockedReason ? "BLOCKED" : "UNBLOCKED", { ...subject, name: person.name }, { reason: blockedReason });
      }),
  };
}

// --- Bookings and money ---

function customerOf(db: Database, booking: Booking) {
  return find(customersOf(db), booking.customerId);
}

const vehicleOf = (db: Database, booking: Booking) => db.vehicles.find((v) => v.id === booking.vehicleId);

function toBookingDetails(db: Database, bookingId: string) {
  const booking = findBooking(db, bookingId);
  const vehicle = vehicleOf(db, booking);
  return {
    ...toDetails(db, withoutCode(booking, "ADMIN")),
    customer: customerOf(db, booking),
    partner: vehicle && find(db.partners, vehicle.partnerId),
  };
}

export function createAdminBookingGateway(backend: Backend): AdminBookingGateway {
  return {
    listBookings: () =>
      backend.request(nothing, z.array(AdminBookingSchema), (_, ctx) => {
        requireAdmin(ctx);
        const { db } = ctx;
        return byTime(db.bookings, (b) => b.createdAt).map((booking) => ({
          booking: withoutCode(booking, "ADMIN"),
          customer: customerOf(db, booking),
          vehicle: vehicleOf(db, booking),
          driverName: booking.mode === "SELF_DRIVE" ? undefined : db.drivers.find((d) => d.id === booking.driverId)?.name,
        }));
      }),
    getBooking: (bookingId) =>
      backend.request(id(bookingId), AdminBookingDetailsSchema, (input, ctx) => {
        requireAdmin(ctx);
        return toBookingDetails(ctx.db, input);
      }),
    cancelBooking: (bookingId, input, key) =>
      backend.request({ schema: CancelForCustomerSchema, value: input }, AdminBookingDetailsSchema, ({ reason }, ctx) => {
        requireAdmin(ctx);
        const { db, at } = ctx;
        const booking = findBooking(db, bookingId);
        once(db, key, `cancel-for-customer:${bookingId}`, () => {
          saveBooking(db, { ...cancelBooking(db, booking, at), cancelNote: reason });
          writeAudit(ctx, "BOOKING_CANCELLED", { type: "BOOKING", id: bookingId, name: customerOf(db, booking).name }, { reason });
          return bookingId;
        });
        return toBookingDetails(db, bookingId);
      }),
    listPayments: () =>
      backend.request(nothing, z.array(AdminPaymentSchema), (_, ctx) => {
        requireAdmin(ctx);
        const { db } = ctx;
        return byTime(db.payments, (p) => p.createdAt).map((payment) => {
          const booking = findBooking(db, payment.bookingId);
          return { payment, mode: booking.mode, range: booking.range, deposit: findDeposit(db, booking), customer: customerOf(db, booking) };
        });
      }),
    listDeposits: () =>
      backend.request(nothing, z.array(AdminDepositSchema), (_, ctx) => {
        requireAdmin(ctx);
        const { db } = ctx;
        return byTime(db.deposits, (d) => d.updatedAt).map((deposit) => {
          const booking = findBooking(db, deposit.bookingId);
          return { deposit, customer: customerOf(db, booking), vehicle: vehicleOf(db, booking) ?? fail("INTERNAL_ERROR", "A deposit without a car") };
        });
      }),
    getEarnings: () =>
      backend.request(nothing, PlatformEarningsSchema, (_, ctx) => {
        requireAdmin(ctx);
        return toPlatformEarnings(ctx.db, ctx.now);
      }),
  };
}

// --- Settings ---

const RATES_SUBJECT: AuditSubject = { type: "RATES", id: "rates", name: "Prices" };

export function createAdminSettingsGateway(backend: Backend): AdminSettingsGateway {
  return {
    saveRates: (input) =>
      backend.request({ schema: SaveRatesSchema, value: input }, RatesSchema, (rates, ctx) => {
        requireAdmin(ctx);
        const changes = findChanges(ctx.db.rates, rates);
        if (changes.length > 0) writeAudit(ctx, "RATES_CHANGED", RATES_SUBJECT, { changes });
        return (ctx.db.rates = rates);
      }),
    saveCentre: (centreId, input) =>
      backend.request({ schema: CentreInputSchema, value: input }, CentreSchema, (change, ctx) => {
        requireAdmin(ctx);
        const centre = find(ctx.db.centres, centreId);
        const { name, address, phone, opensAt, closesAt } = centre;
        // The same number with or without spaces is no change.
        const next = { ...change, phone: phone.replace(/\s/g, "") === change.phone ? phone : change.phone };
        const changes = findChanges({ name, address, phone, opensAt, closesAt }, next);
        if (changes.length > 0) writeAudit(ctx, "CENTRE_CHANGED", { type: "CENTRE", id: centreId, name }, { changes });
        return Object.assign(centre, next, { place: { ...centre.place, label: change.name } });
      }),
    listOffers: () =>
      backend.request(nothing, z.array(OfferSchema), (_, ctx) => {
        requireAdmin(ctx);
        return newestFirst(ctx.db.offers);
      }),
    createOffer: (input, key) =>
      backend.request({ schema: OfferInputSchema, value: input }, OfferSchema, (offer, ctx) => {
        requireAdmin(ctx);
        const { db, now } = ctx;
        const offerId = once(db, key, `create-offer:${offer.code}`, () => {
          if (Date.parse(offer.endsAt) <= now.getTime()) fail("VALIDATION_FAILED", "The offer must end in the future");
          if (db.offers.some((o) => o.code === offer.code)) fail("OFFER_CODE_TAKEN", "This code was already used");
          const newId = nextId(db, "offer");
          db.offers.push({ id: newId, ...offer });
          writeAudit(ctx, "OFFER_CREATED", { type: "OFFER", id: newId, name: offer.code });
          return newId;
        });
        return find(db.offers, offerId);
      }),
    endOffer: (offerId) =>
      backend.request(id(offerId), OfferSchema, (input, ctx) => {
        requireAdmin(ctx);
        const offer = find(ctx.db.offers, input);
        if (Date.parse(offer.endsAt) > ctx.now.getTime()) {
          offer.endsAt = ctx.at;
          writeAudit(ctx, "OFFER_ENDED", { type: "OFFER", id: offer.id, name: offer.code });
        }
        return offer;
      }),
  };
}

export function createAdminAuditGateway(backend: Backend): AdminAuditGateway {
  return {
    listEntries: () =>
      backend.request(nothing, z.array(AuditEntrySchema), (_, ctx) => {
        requireAdmin(ctx);
        return newestFirst(ctx.db.audit);
      }),
  };
}

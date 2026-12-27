import { MarkReadSchema, NotificationPreferencesSchema, NotificationSchema, OfferSchema, RatesSchema } from "@car-rentals/contracts";
import type { InfoGateway, NotificationGateway } from "@car-rentals/core";
import { z } from "zod";
import { requireUser, type Backend, type RequestContext } from "../backend";
import { fail } from "../errors";
import { DEFAULT_PREFERENCES, toNotifications } from "../notifications";

const nothing = { schema: z.undefined(), value: undefined };

function requireCustomer(ctx: RequestContext) {
  const user = requireUser(ctx);
  return user.role === "CUSTOMER" ? user : fail("FORBIDDEN", "Only customers have messages here");
}

export function createNotificationGateway(backend: Backend): NotificationGateway {
  return {
    listNotifications: () =>
      backend.request(nothing, z.array(NotificationSchema), (_, ctx) => toNotifications(ctx.db, requireCustomer(ctx).id, new Set(ctx.db.readNotificationIds))),
    markRead: (input) =>
      backend.request({ schema: MarkReadSchema, value: input }, z.undefined(), ({ notificationIds }, ctx) => {
        const read = new Set(ctx.db.readNotificationIds);
        // Only messages of this customer. Anything else is ignored.
        const own = new Set(toNotifications(ctx.db, requireCustomer(ctx).id, read).map((n) => n.id));
        ctx.db.readNotificationIds = [...new Set([...read, ...notificationIds.filter((id) => own.has(id))])];
      }),
    getPreferences: () =>
      backend.request(nothing, NotificationPreferencesSchema, (_, ctx) => ctx.db.preferences[requireCustomer(ctx).id] ?? DEFAULT_PREFERENCES),
    savePreferences: (input) =>
      backend.request({ schema: NotificationPreferencesSchema, value: input }, NotificationPreferencesSchema, (preferences, ctx) => {
        ctx.db.preferences[requireCustomer(ctx).id] = preferences;
        return preferences;
      }),
  };
}

export function createInfoGateway(backend: Backend): InfoGateway {
  return {
    getRates: () => backend.request(nothing, RatesSchema, (_, { db }) => db.rates),
    listOffers: () =>
      backend.request(nothing, z.array(OfferSchema), (_, { db, now }) => db.offers.filter((o) => Date.parse(o.endsAt) > now.getTime())),
  };
}

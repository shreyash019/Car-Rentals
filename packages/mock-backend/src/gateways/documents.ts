import { DocumentRecordSchema, SubmitLicenceSchema } from "@car-rentals/contracts";
import type { DocumentGateway } from "@car-rentals/core";
import { z } from "zod";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import { fail } from "../errors";
import { findLicence, submitLicence } from "../licence";

function requireCustomer(ctx: RequestContext) {
  const user = requireUser(ctx);
  return user.role === "CUSTOMER" ? user : fail("FORBIDDEN", "Only customers have a driving licence here");
}

export function createDocumentGateway(backend: Backend): DocumentGateway {
  return {
    getLicence: () =>
      backend.request({ schema: z.undefined(), value: undefined }, DocumentRecordSchema.nullable(), (_, ctx) => findLicence(ctx.db, requireCustomer(ctx).id) ?? null),
    submitLicence: (input, key) =>
      backend.request({ schema: SubmitLicenceSchema, value: input }, DocumentRecordSchema, ({ fileName }, ctx) => {
        const { id } = requireCustomer(ctx);
        if (!key) fail("VALIDATION_FAILED", "An idempotency key is required");
        // The key doesn't name the customer, so two customers may send the same one.
        once(ctx.db, `${id}:${key}`, "submit-licence", () => submitLicence(ctx.db, id, fileName, ctx.at).id);
        return findLicence(ctx.db, id) ?? fail("NOT_FOUND", "No licence");
      }),
  };
}

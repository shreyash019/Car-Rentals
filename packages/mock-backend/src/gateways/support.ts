import {
  AdminSupportRequestSchema,
  IdSchema,
  ReportProblemSchema,
  SupportReplySchema,
  SupportRequestSchema,
  type Customer,
  type SupportMessage,
  type SupportState,
} from "@car-rentals/contracts";
import type { AdminSupportGateway, SupportGateway } from "@car-rentals/core";
import { z } from "zod";
import { requireAdmin, writeAudit } from "../audit";
import { once, requireUser, type Backend, type RequestContext } from "../backend";
import type { Database } from "../database";
import { fail } from "../errors";
import { nextId } from "../lifecycle";
import { findVisible } from "./visible";

const nothing = { schema: z.undefined(), value: undefined };
const id = (value: string) => ({ schema: IdSchema, value });

type StoredRequest = Database["supportRequests"][number];

const latestFirst = (requests: StoredRequest[]) => [...requests].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

const findRequest = (requests: StoredRequest[], requestId: string) =>
  requests.find((r) => r.id === requestId) ?? fail("NOT_FOUND", `No problem ${requestId}`);

function addMessage(request: StoredRequest, from: SupportMessage["from"], text: string, at: string) {
  if (request.state === "CLOSED") fail("INVALID_STATE", "This problem is closed");
  request.messages.push({ from, text, at });
  move(request, from === "SUPPORT" ? "ANSWERED" : "OPEN", at);
}

function move(request: StoredRequest, state: SupportState, at: string) {
  request.state = state;
  request.updatedAt = at;
}

function requireCustomer(ctx: RequestContext) {
  const user = requireUser(ctx);
  return user.role === "CUSTOMER" ? user : fail("FORBIDDEN", "Only customers can report a problem here");
}

/** Problems of other customers look as if they didn't exist. */
function ownRequests(ctx: RequestContext) {
  const { id: customerId } = requireCustomer(ctx);
  return ctx.db.supportRequests.filter((r) => r.customerId === customerId);
}

/** A blocked customer can still ask for help. */
export function createSupportGateway(backend: Backend): SupportGateway {
  return {
    listRequests: () => backend.request(nothing, z.array(SupportRequestSchema), (_, ctx) => latestFirst(ownRequests(ctx))),
    getRequest: (requestId) => backend.request(id(requestId), SupportRequestSchema, (input, ctx) => findRequest(ownRequests(ctx), input)),
    report: (input, key) =>
      backend.request({ schema: ReportProblemSchema, value: input }, SupportRequestSchema, ({ topic, bookingId, text }, ctx) => {
        const { db, at } = ctx;
        const customer = requireCustomer(ctx);
        const requestId = once(db, key, `report-problem:${customer.id}`, () => {
          if (bookingId) findVisible(ctx, bookingId);
          const newId = nextId(db, "problem");
          db.supportRequests.push({
            id: newId,
            customerId: customer.id,
            topic,
            bookingId,
            state: "OPEN",
            messages: [{ from: "CUSTOMER", text, at }],
            createdAt: at,
            updatedAt: at,
          });
          return newId;
        });
        return findRequest(ownRequests(ctx), requestId);
      }),
    reply: (requestId, input, key) =>
      backend.request({ schema: SupportReplySchema, value: input }, SupportRequestSchema, ({ text }, ctx) => {
        const request = findRequest(ownRequests(ctx), requestId);
        once(ctx.db, key, `reply:${requestId}`, () => {
          addMessage(request, "CUSTOMER", text, ctx.at);
          return requestId;
        });
        return request;
      }),
    close: (requestId) =>
      backend.request(id(requestId), SupportRequestSchema, (input, ctx) => {
        const request = findRequest(ownRequests(ctx), input);
        if (request.state !== "CLOSED") move(request, "CLOSED", ctx.at);
        return request;
      }),
  };
}

const customerOf = (db: Database, { customerId }: StoredRequest) =>
  db.users.find((u): u is Customer => u.role === "CUSTOMER" && u.id === customerId) ?? fail("INTERNAL_ERROR", "A problem without a customer");

export function createAdminSupportGateway(backend: Backend): AdminSupportGateway {
  const toOutput = (db: Database, request: StoredRequest) => ({ request, customer: customerOf(db, request) });
  const log = (ctx: RequestContext, action: "PROBLEM_ANSWERED" | "PROBLEM_CLOSED", request: StoredRequest) =>
    writeAudit(ctx, action, { type: "PROBLEM", id: request.id, name: customerOf(ctx.db, request).name });

  return {
    listRequests: () =>
      backend.request(nothing, z.array(AdminSupportRequestSchema), (_, ctx) => {
        requireAdmin(ctx);
        return latestFirst(ctx.db.supportRequests).map((r) => toOutput(ctx.db, r));
      }),
    getRequest: (requestId) =>
      backend.request(id(requestId), AdminSupportRequestSchema, (input, ctx) => {
        requireAdmin(ctx);
        return toOutput(ctx.db, findRequest(ctx.db.supportRequests, input));
      }),
    answer: (requestId, input, key) =>
      backend.request({ schema: SupportReplySchema, value: input }, AdminSupportRequestSchema, ({ text }, ctx) => {
        requireAdmin(ctx);
        const request = findRequest(ctx.db.supportRequests, requestId);
        once(ctx.db, key, `answer:${requestId}`, () => {
          addMessage(request, "SUPPORT", text, ctx.at);
          log(ctx, "PROBLEM_ANSWERED", request);
          return requestId;
        });
        return toOutput(ctx.db, request);
      }),
    close: (requestId) =>
      backend.request(id(requestId), AdminSupportRequestSchema, (input, ctx) => {
        requireAdmin(ctx);
        const request = findRequest(ctx.db.supportRequests, input);
        if (request.state !== "CLOSED") {
          move(request, "CLOSED", ctx.at);
          log(ctx, "PROBLEM_CLOSED", request);
        }
        return toOutput(ctx.db, request);
      }),
  };
}

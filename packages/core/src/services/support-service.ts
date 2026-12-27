import type { ProblemForm, ReplyForm } from "../forms/support";
import type { AdminSupportGateway, SupportGateway } from "../gateways";
import { utcToLocal } from "../mappers/date";
import { fingerprint } from "../mappers/fingerprint";
import { toAdminProblemView, toSupportRequestView, type AdminProblemView, type SupportRequestView } from "../mappers/support";

// Keys for messages come from the number of messages on the screen. Sending again after an error keeps the number, so
// nothing is saved twice. After an answer the number is higher, so the same words can be sent again.
const toKey = (action: string, { id, messages }: Conversation) => `${action}-${id}-${messages.length}`;
type Conversation = Pick<SupportRequestView, "id" | "messages">;

export function createSupportService(gateway: SupportGateway, now: () => Date) {
  return {
    list: async (): Promise<SupportRequestView[]> => (await gateway.listRequests()).map(toSupportRequestView),
    get: async (requestId: string): Promise<SupportRequestView> => toSupportRequestView(await gateway.getRequest(requestId)),
    /** The same words on the same day are the same problem, so a retry never reports it twice. */
    async report({ topic, text }: ProblemForm, bookingId?: string): Promise<SupportRequestView> {
      const input = { topic, text, bookingId };
      const day = utcToLocal(now().toISOString()).slice(0, 10);
      return toSupportRequestView(await gateway.report(input, `problem-${day}-${fingerprint(input)}`));
    },
    reply: async (request: Conversation, { text }: ReplyForm): Promise<SupportRequestView> =>
      toSupportRequestView(await gateway.reply(request.id, { text }, toKey("reply", request))),
    close: async (requestId: string): Promise<SupportRequestView> => toSupportRequestView(await gateway.close(requestId)),
  };
}
export type SupportService = ReturnType<typeof createSupportService>;

/** The same problems, seen by an admin. */
export function createAdminSupportService(gateway: AdminSupportGateway) {
  return {
    list: async (): Promise<AdminProblemView[]> => (await gateway.listRequests()).map(toAdminProblemView),
    get: async (requestId: string): Promise<AdminProblemView> => toAdminProblemView(await gateway.getRequest(requestId)),
    answer: async (request: Conversation, { text }: ReplyForm): Promise<AdminProblemView> =>
      toAdminProblemView(await gateway.answer(request.id, { text }, toKey("answer", request))),
    close: async (requestId: string): Promise<AdminProblemView> => toAdminProblemView(await gateway.close(requestId)),
  };
}
export type AdminSupportService = ReturnType<typeof createAdminSupportService>;

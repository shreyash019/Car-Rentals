import { z } from "zod";
import { IdSchema, UtcDateTimeSchema } from "./common";

// Problems that customers report, and the answers.

/** `OPEN` ⇄ `ANSWERED` → `CLOSED`. A new message of the customer opens it again. A closed one can also come straight from `OPEN`. */
export const SupportStateSchema = z.enum(["OPEN", "ANSWERED", "CLOSED"]);
export type SupportState = z.infer<typeof SupportStateSchema>;

export const SupportTopicSchema = z.enum(["BOOKING", "PAYMENT", "DRIVER", "CAR", "ACCOUNT", "OTHER"]);
export type SupportTopic = z.infer<typeof SupportTopicSchema>;

const MessageTextSchema = z.string().trim().min(1).max(1000);

export const SupportMessageSchema = z.object({
  from: z.enum(["CUSTOMER", "SUPPORT"]),
  text: MessageTextSchema,
  at: UtcDateTimeSchema,
});
export type SupportMessage = z.infer<typeof SupportMessageSchema>;

export const SupportRequestSchema = z.object({
  id: IdSchema,
  topic: SupportTopicSchema,
  /** Missing when it isn't about one booking. */
  bookingId: IdSchema.optional(),
  state: SupportStateSchema,
  /** Oldest first. The first one is the problem. */
  messages: z.array(SupportMessageSchema).min(1),
  createdAt: UtcDateTimeSchema,
  updatedAt: UtcDateTimeSchema,
});
export type SupportRequest = z.infer<typeof SupportRequestSchema>;

export const ReportProblemSchema = z.object({
  topic: SupportTopicSchema,
  bookingId: IdSchema.optional(),
  text: MessageTextSchema.min(10),
});
export type ReportProblem = z.infer<typeof ReportProblemSchema>;

export const SupportReplySchema = z.object({ text: MessageTextSchema });
export type SupportReply = z.infer<typeof SupportReplySchema>;

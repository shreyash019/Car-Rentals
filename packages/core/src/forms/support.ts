import { SupportTopicSchema } from "@car-rentals/contracts";
import { z } from "zod";

const LONGEST = 1000;
const text = (shortest: number, message: string) => z.string().trim().min(shortest, message).max(LONGEST, `Use ${LONGEST} characters or fewer`);

export const problemFormSchema = z.object({
  topic: z.string().min(1, "Choose what it is about").pipe(SupportTopicSchema),
  text: text(10, "Tell us what happened, in at least 10 characters"),
});
export type ProblemFormValues = Record<keyof z.input<typeof problemFormSchema>, string>;
export type ProblemForm = z.output<typeof problemFormSchema>;

/** For the customer and for the person who answers. */
export const replyFormSchema = z.object({ text: text(1, "Write a message first") });
export type ReplyForm = z.infer<typeof replyFormSchema>;

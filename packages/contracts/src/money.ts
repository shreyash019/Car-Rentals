import { z } from "zod";
import { IdSchema, PaiseSchema, TimeRangeSchema, UtcDateTimeSchema } from "./common";

// Totals for the earnings pages. The backend adds them up, so every role sees the same numbers.

/** How many weeks the backend sends for a chart. */
export const MONEY_WEEKS = 8;

/** Money that was earned in one week, Monday to Sunday in the city. */
export const MoneyWeekSchema = z.object({ range: TimeRangeSchema, paidPaise: PaiseSchema, pendingPaise: PaiseSchema });
export type MoneyWeek = z.infer<typeof MoneyWeekSchema>;

/** The latest weeks, oldest first. Weeks without money are there too. */
export const MoneyWeeksSchema = z.array(MoneyWeekSchema).length(MONEY_WEEKS);

export const MoneyTotalsSchema = z
  .object({ earnedPaise: PaiseSchema, paidPaise: PaiseSchema, pendingPaise: PaiseSchema })
  .refine((t) => t.paidPaise + t.pendingPaise === t.earnedPaise, { message: "Paid and pending must add up to what was earned", path: ["earnedPaise"] });
export type MoneyTotals = z.infer<typeof MoneyTotalsSchema>;

/** Someone who gets money every week: a driver from the partner, or a partner from the platform. */
export const PayeeSchema = z.object({
  id: IdSchema,
  name: z.string(),
  paidPaise: PaiseSchema,
  /** Still to pay. */
  owedPaise: PaiseSchema,
  /** When the owed part is paid. Missing when nothing is owed. */
  payAt: UtcDateTimeSchema.optional(),
});
export type Payee = z.infer<typeof PayeeSchema>;

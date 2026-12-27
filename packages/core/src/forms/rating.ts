import { z } from "zod";

const STARS = "Choose 1 to 5 stars";

export const ratingFormSchema = z.object({
  /** null until someone chooses. */
  stars: z.int(STARS).min(1, STARS).max(5, STARS).nullable().refine((stars) => stars !== null, STARS).transform(Number),
  comment: z.string().trim().max(500, "Use 500 characters or fewer"),
});
export type RatingFormValues = z.input<typeof ratingFormSchema>;
export type RatingForm = z.output<typeof ratingFormSchema>;

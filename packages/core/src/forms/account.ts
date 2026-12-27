import { z } from "zod";
import { fullName, phoneFields } from "./auth";
import { pageNumber } from "./page";

/** The email isn't here: changing it needs a code sent to the new address. */
export const profileFormSchema = z.object({ name: fullName, ...phoneFields });
export type ProfileForm = z.infer<typeof profileFormSchema>;

/** For lists that have only pages in their link. */
export const pageSchema = z.object({ page: pageNumber });

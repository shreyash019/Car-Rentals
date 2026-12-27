import { z } from "zod";

/** Page number in a link. Anything else means the first page. */
export const pageNumber = z.coerce.number().int().min(1).catch(1);

import { z } from "zod";

export const ErrorCodeSchema = z.enum([
  "VALIDATION_FAILED",
  "UNAUTHENTICATED",
  "INVALID_CREDENTIALS",
  "INVALID_CODE",
  "ACCOUNT_EXISTS",
  "FORBIDDEN",
  "NOT_FOUND",
  "INVALID_STATE",
  "VEHICLE_UNAVAILABLE",
  "EXTENSION_UNAVAILABLE",
  "CENTRE_CLOSED",
  "QUOTE_EXPIRED",
  "LICENCE_NOT_APPROVED",
  "PAYMENT_FAILED",
  "PLATE_TAKEN",
  "DATES_UNAVAILABLE",
  "REQUEST_CLOSED",
  "ACCOUNT_BLOCKED",
  "OFFER_CODE_TAKEN",
  "IDEMPOTENCY_MISMATCH",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

/** Every gateway fails with this shape. `message` is for logs, not for users. */
export const ApiErrorSchema = z.object({
  code: ErrorCodeSchema,
  message: z.string(),
  /** Field path → problem, e.g. { "range.end": "End must be after start" }. */
  fieldErrors: z.record(z.string(), z.string()),
  /** True when sending the same request again may work. */
  retryable: z.boolean(),
  requestId: z.string(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

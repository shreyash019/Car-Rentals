import type { ApiError, ErrorCode } from "@car-rentals/contracts";

/** The only error a gateway may throw. */
export class GatewayError extends Error {
  readonly details: ApiError;

  constructor(details: ApiError) {
    super(details.message);
    this.name = "GatewayError";
    this.details = details;
  }
}

const USER_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_FAILED: "Some details aren't right. Check them and try again.",
  UNAUTHENTICATED: "Please log in to continue.",
  INVALID_CREDENTIALS: "That email or password isn't right. Check them and try again.",
  INVALID_CODE: "That code isn't right, or it has expired. Check it or ask for a new one.",
  ACCOUNT_EXISTS: "There's already an account with this email. Log in instead.",
  FORBIDDEN: "You don't have access to this.",
  NOT_FOUND: "We couldn't find what you're looking for.",
  INVALID_STATE: "This has changed since you opened it. Refresh the page and try again.",
  VEHICLE_UNAVAILABLE: "This car was just taken. Please choose another one.",
  EXTENSION_UNAVAILABLE: "The car or your driver has another booking soon after yours. Choose less extra time.",
  CENTRE_CLOSED: "The centre is closed at one of these times. Choose a pick-up and return time when it is open.",
  QUOTE_EXPIRED: "This price has expired. Get a new price to continue.",
  LICENCE_NOT_APPROVED: "You need an approved driving licence to book a self-drive car.",
  PAYMENT_FAILED: "The payment didn't go through. You can try again.",
  PLATE_TAKEN: "A car with this number plate is already in the system.",
  DATES_UNAVAILABLE: "The car is booked or blocked on some of these days. Choose other days.",
  REQUEST_CLOSED: "This request is closed. The time was up, or the customer cancelled.",
  ACCOUNT_BLOCKED: "This account is blocked, so this isn't possible. Your account page says why.",
  OFFER_CODE_TAKEN: "This code was already used. Choose another one.",
  IDEMPOTENCY_MISMATCH: "Something went wrong with this request. Refresh the page and try again.",
  NETWORK_ERROR: "We couldn't connect. Check your internet and try again.",
  INTERNAL_ERROR: "Something went wrong on our side. Please try again.",
};

export type UserError = {
  code: ErrorCode;
  /** Safe to show. */
  message: string;
  fieldErrors: Record<string, string>;
  canRetry: boolean;
  /** For support. Missing when the failure happened inside the app. */
  requestId?: string;
};

/** Turns anything thrown into a simple message. Users never see the raw error. */
export function toUserError(error: unknown): UserError {
  if (error instanceof GatewayError) {
    const { code, fieldErrors, retryable, requestId } = error.details;
    return { code, message: USER_MESSAGES[code], fieldErrors, canRetry: retryable, requestId };
  }
  return { code: "INTERNAL_ERROR", message: USER_MESSAGES.INTERNAL_ERROR, fieldErrors: {}, canRetry: true };
}

import type { ErrorCode } from "@car-rentals/contracts";

const RETRYABLE: ReadonlySet<ErrorCode> = new Set(["NETWORK_ERROR", "INTERNAL_ERROR"]);

/** Thrown inside the mock. The request wrapper turns it into a GatewayError with a request ID. */
export class BackendError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }

  get retryable() {
    return RETRYABLE.has(this.code);
  }
}

export function fail(code: ErrorCode, message: string, fieldErrors?: Record<string, string>): never {
  throw new BackendError(code, message, fieldErrors);
}

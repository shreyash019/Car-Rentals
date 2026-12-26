import type { UseQueryResult } from "@tanstack/react-query";
import { toUserError, type UserError } from "@car-rentals/core";

export type LoadError = { status: "ERROR"; code: UserError["code"]; message: string; isRetrying: boolean; onRetry?: () => void };

/** What a screen needs to know about data that is on its way. */
export type Loadable<T> = { status: "LOADING" } | LoadError | { status: "READY"; data: T };

export function toLoadable<T>({ data, error, isFetching, refetch }: UseQueryResult<T>): Loadable<T> {
  // Old data is better than an error message.
  if (data !== undefined) return { status: "READY", data };
  if (!error) return { status: "LOADING" };
  const { code, message, canRetry } = toUserError(error);
  return { status: "ERROR", code, message, isRetrying: isFetching, onRetry: canRetry ? () => void refetch() : undefined };
}

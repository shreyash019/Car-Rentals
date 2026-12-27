import type { SessionUserView } from "@car-rentals/core";

/** Pages for drivers. "/drivers" belongs to partners. */
export const isDriverPath = (path: string) => /^\/driver(\/|\?|$)/.test(path);

/** Where someone starts in this app. Undefined for people who have no pages here. */
export function toHomeHref(role?: SessionUserView["role"]): string | undefined {
  if (role === "DRIVER") return "/driver";
  return role === "PARTNER" ? "/dashboard" : undefined;
}

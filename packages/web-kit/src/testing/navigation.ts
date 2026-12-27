import { useSyncExternalStore } from "react";

// A small stand-in for the Next.js router: it only remembers the address.

let current = "/";
const listeners = new Set<() => void>();

export const address = () => current;

export function goTo(href: string) {
  current = href;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const useAddress = () => new URL(useSyncExternalStore(subscribe, address), "http://app.invalid");

const router = { push: goTo, replace: goTo };
export const useRouter = () => router;
export const usePathname = () => useAddress().pathname;
export const useSearchParams = () => useAddress().searchParams;

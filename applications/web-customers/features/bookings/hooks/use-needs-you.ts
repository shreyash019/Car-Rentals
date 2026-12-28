import { toCustomerTodos, type BookingSummaryView, type CustomerTodo } from "@car-rentals/core";
import { useLicence } from "@/features/documents";

function toLink(about: CustomerTodo["about"]) {
  switch (about.type) {
    case "LATE_CAR":
      return { href: `/bookings/${about.id}`, label: "Open booking" };
    case "PAYMENT":
      return { href: `/checkout/${about.id}`, label: "Pay now" };
    case "LICENCE":
      return { href: "/account/documents", label: "Send your licence" };
  }
}

/** A car that should be back, open payments, and a licence that has to be sent again. */
export function useNeedsYou() {
  const licence = useLicence();
  return {
    isLoading: licence.status === "LOADING",
    toList: (bookings: BookingSummaryView[]) => ({
      items: toCustomerTodos(bookings, licence.status === "READY" ? licence.data : undefined).map(({ about, ...todo }) => ({ ...todo, link: toLink(about) })),
      // Without the licence we don't know whether something waits.
      nothing: licence.status === "ERROR" ? "You have no open payments. We couldn't check your driving licence." : undefined,
    }),
  };
}

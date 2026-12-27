import { DEPOSIT_FILTERS, PAYMENT_FILTERS } from "@car-rentals/core";
import { useAdminList } from "@/features/list";
import { services } from "@/lib/services";

const LISTS = {
  payments: { load: () => services.adminBookings.listPayments(), path: "/payments", options: PAYMENT_FILTERS },
  deposits: { load: () => services.adminBookings.listDeposits(), path: "/deposits", options: DEPOSIT_FILTERS },
};
export type MoneyListName = keyof typeof LISTS;

export function useMoneyList(name: MoneyListName) {
  const list = useAdminList({ queryKey: [name], ...LISTS[name] });
  if (list.status !== "READY") return list;
  return { ...list, items: list.items.map((row) => ({ ...row, href: `/bookings/${row.bookingId}` })) };
}
export type MoneyRow = Extract<ReturnType<typeof useMoneyList>, { status: "READY" }>["items"][number];

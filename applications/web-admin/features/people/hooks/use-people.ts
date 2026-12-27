import { useQuery } from "@tanstack/react-query";
import { CAR_FILTERS, CHECK_TYPE_FILTERS, PEOPLE_FILTERS, type AdminRow, type AdminSubjectView } from "@car-rentals/core";
import { toLoadable } from "@car-rentals/web-kit";
import { useAdminList } from "@/features/list";
import { toHref } from "@/lib/links";
import { services } from "@/lib/services";

const LISTS = {
  partners: { load: () => services.adminPeople.listPartners(), path: "/partners/accounts", options: PEOPLE_FILTERS },
  drivers: { load: () => services.adminPeople.listDrivers(), path: "/drivers", options: PEOPLE_FILTERS },
  cars: { load: () => services.adminPeople.listCars(), path: "/vehicles", options: CAR_FILTERS },
  customers: { load: () => services.adminPeople.listCustomers(), path: "/customers", options: PEOPLE_FILTERS },
};
export type PeopleListName = keyof typeof LISTS;

/** The check of a driver is their only page, so there is none before the first papers are sent. */
const toRowHref = ({ id, type, wasSent }: AdminRow) => (type === "DRIVER" && !wasSent ? undefined : toHref({ type, id }));

export function usePeopleList(name: PeopleListName) {
  const list = useAdminList({ queryKey: [name], ...LISTS[name] });
  if (list.status !== "READY") return list;
  return { ...list, items: list.items.map((row) => ({ ...row, href: toRowHref(row) })) };
}
export type PeopleRow = Extract<ReturnType<typeof usePeopleList>, { status: "READY" }>["items"][number];

export function useCheckList() {
  const list = useAdminList({ queryKey: ["checks"], load: () => services.adminPeople.listChecks(), path: "/partners/verify", options: CHECK_TYPE_FILTERS });
  if (list.status !== "READY") return list;
  return { ...list, items: list.items.map((check) => ({ ...check, href: `/partners/verify/${check.id}` })) };
}
export type CheckRow = Extract<ReturnType<typeof useCheckList>, { status: "READY" }>["items"][number];

const LOADERS = {
  partner: (id: string) => services.adminPeople.getPartner(id),
  car: (id: string) => services.adminPeople.getCar(id),
  customer: (id: string) => services.adminPeople.getCustomer(id),
  check: (id: string) => services.adminPeople.getCheck(id),
};
export type SubjectSource = keyof typeof LOADERS;

const withHrefs = (subject: AdminSubjectView) => ({ ...subject, links: subject.links.map(({ label, about }) => ({ label, href: toHref(about) })) });
export type Subject = ReturnType<typeof withHrefs>;

export function useSubject(source: SubjectSource, id: string) {
  const subject = toLoadable(useQuery({ queryKey: ["admin", "subject", source, id], queryFn: () => LOADERS[source](id) }));
  return subject.status === "READY" ? ({ status: "READY", data: withHrefs(subject.data) } as const) : subject;
}

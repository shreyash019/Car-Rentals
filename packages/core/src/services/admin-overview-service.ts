import type { AdminAuditGateway } from "../gateways";
import type { AdminBookingRow } from "../mappers/admin-booking";
import type { AdminCheckRow } from "../mappers/admin-people";
import { toAuditEntryView, type AuditEntryView } from "../mappers/audit";
import type { AdminProblemView } from "../mappers/support";
import type { AdminBookingService } from "./admin-booking-service";
import type { AdminPeopleService } from "./admin-people-service";
import type { AdminSupportService } from "./support-service";

/** The first few of each. The numbers count all of them. */
const SHOWN = 4;

type Part<T> = { count: number; first: T[] };
export type AdminOverview = {
  checks: Part<AdminCheckRow>;
  problems: Part<AdminProblemView>;
  /** Cars that should be back. */
  late: Part<AdminBookingRow>;
  /** Bookings that run now. */
  running: number;
  history: AuditEntryView[];
};

const toPart = <T>(items: T[]): Part<T> => ({ count: items.length, first: items.slice(0, SHOWN) });

type Sources = { people: Pick<AdminPeopleService, "listChecks">; bookings: Pick<AdminBookingService, "list">; support: Pick<AdminSupportService, "list"> };

export function createAdminOverviewService({ people, bookings, support }: Sources, audit: AdminAuditGateway) {
  return {
    async getOverview(): Promise<AdminOverview> {
      const [checks, problems, all, entries] = await Promise.all([people.listChecks(), support.list(), bookings.list(), audit.listEntries()]);
      return {
        checks: toPart(checks),
        // The list starts with the latest change. Here the longest wait is first.
        problems: toPart(problems.filter((p) => p.groups.includes("OPEN")).reverse()),
        late: toPart(all.filter((b) => b.isLate)),
        running: all.filter((b) => b.tab === "active").length,
        history: entries.slice(0, SHOWN).map(toAuditEntryView),
      };
    },
    listHistory: async (): Promise<AuditEntryView[]> => (await audit.listEntries()).map(toAuditEntryView),
  };
}
export type AdminOverviewService = ReturnType<typeof createAdminOverviewService>;

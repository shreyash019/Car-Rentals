import type { CheckState, DriverAccount } from "@car-rentals/contracts";
import type { DriverGateway } from "../gateways";
import { toCheckView, type CheckView } from "../mappers/check";
import { toCheckProgress } from "../mappers/check-progress";
import type { Fact } from "../mappers/facts";
import type { PartnerService } from "./partner-service";

const LONGEST_FILE_NAME = 200;
const WAIT = "This usually takes up to two working days.";

/** The same check as in the partner pages, in words for the driver. */
const TEXTS: Partial<Record<CheckState, [title: string, message: string]>> = {
  DRAFT: ["Add your driving licence", "Add it here and send it to us. Your partner can do this too."],
  SUBMITTED: ["We have your licence", WAIT],
  IN_REVIEW: ["We're checking your licence", WAIT],
  APPROVED: ["You're approved", "Go online on the start page to get trips."],
};

export type DriverAccountView = { check: CheckView; facts: Fact[] };

export function toDriverAccountView({ driver, partnerName, documents }: DriverAccount): DriverAccountView {
  const check = toCheckView({ type: "DRIVER", id: driver.id }, driver, documents);
  const [title, message] = driver.blockedReason ? ["You're blocked", driver.blockedReason] : (TEXTS[driver.state] ?? [check.title, check.message]);
  return {
    check: { ...check, title, message, progress: toCheckProgress(driver.state, driver.blockedReason, { sender: "you or your partner", team: "our team" }) },
    facts: [
      { label: "Name", value: driver.name },
      { label: "Phone", value: driver.phone },
      { label: "Email", value: driver.email },
      { label: "Partner", value: partnerName },
    ],
  };
}

/** The account of the current driver. `savePaper` and `sendForCheck` work like those of the partner service. */
export function createDriverService(gateway: DriverGateway) {
  const papers: Pick<PartnerService, "savePaper" | "sendForCheck"> = {
    async savePaper(_subject, _kind, fileName) {
      await gateway.saveLicence({ fileName: fileName.slice(-LONGEST_FILE_NAME) });
    },
    sendForCheck: () => gateway.submitForCheck(),
  };
  return {
    ...papers,
    async getAccount(): Promise<DriverAccountView> {
      return toDriverAccountView(await gateway.getAccount());
    },
    async setOnline(isOnline: boolean): Promise<void> {
      await gateway.setOnline({ isOnline });
    },
  };
}
export type DriverService = ReturnType<typeof createDriverService>;

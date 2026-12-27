import type { DocumentRecord, PartnerAccount } from "@car-rentals/contracts";
import type { BusinessForm } from "../forms/partner";
import type { PartnerGateway } from "../gateways";
import { toCheckView, type CheckView } from "../mappers/check";
import type { Fact } from "../mappers/facts";
import { toPhoneFields } from "../mappers/phone";

const LONGEST_FILE_NAME = 200;

export type PartnerAccountView = {
  id: string;
  /** Empty until the details are filled in. */
  name: string;
  email: string;
  facts: Fact[];
  form: BusinessForm;
  check: CheckView;
  /** Where the sign-up is. DONE: it was sent at least once. */
  step: "DETAILS" | "PAPERS" | "DONE";
};

export function toPartnerAccountView({ partner, documents }: PartnerAccount): PartnerAccountView {
  const { id, name, contactName, phone, address, email, state } = partner;
  return {
    id,
    name,
    email,
    facts: [
      { label: "Business", value: name },
      { label: "Contact person", value: contactName },
      { label: "Phone", value: phone },
      { label: "Email", value: email },
      { label: "Address", value: address },
    ],
    form: { name, contactName, address, ...toPhoneFields(phone) },
    check: toCheckView({ type: "PARTNER", id }, partner, documents),
    step: state !== "DRAFT" ? "DONE" : name ? "PAPERS" : "DETAILS",
  };
}

/** The business of the current partner, and the papers of everything that gets checked. */
export function createPartnerService(gateway: PartnerGateway) {
  return {
    async getAccount(): Promise<PartnerAccountView> {
      return toPartnerAccountView(await gateway.getAccount());
    },
    async saveBusiness({ name, contactName, countryCode, phone, address }: BusinessForm): Promise<PartnerAccountView> {
      return toPartnerAccountView(await gateway.updateBusiness({ name, contactName, phone: `${countryCode}${phone}`, address }));
    },
    /** Adds a paper, or replaces the one of the same kind. Only the name of the file is sent. */
    async savePaper(subject: CheckView["subject"], kind: DocumentRecord["kind"], fileName: string): Promise<void> {
      await gateway.saveDocument({ subject, kind, fileName: fileName.slice(-LONGEST_FILE_NAME) });
    },
    sendForCheck: (subject: CheckView["subject"]): Promise<void> => gateway.submitForCheck(subject),
  };
}
export type PartnerService = ReturnType<typeof createPartnerService>;

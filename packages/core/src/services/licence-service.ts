import type { DocumentGateway } from "../gateways";
import { toLicenceView, type LicenceView } from "../mappers/licence";

const LONGEST_NAME = 200;

/** Driving licence of the current customer. */
export function createLicenceService(documents: DocumentGateway) {
  return {
    async get(): Promise<LicenceView> {
      return toLicenceView(await documents.getLicence());
    },
    /** Does nothing while a licence is being checked. The key belongs to the last one, so a retry sends one licence. */
    async submit(fileName: string): Promise<LicenceView> {
      const last = await documents.getLicence();
      if (!toLicenceView(last).canUpload) return toLicenceView(last);
      return toLicenceView(await documents.submitLicence({ fileName: fileName.slice(-LONGEST_NAME) }, `licence-after-${last?.updatedAt ?? "none"}`));
    },
  };
}
export type LicenceService = ReturnType<typeof createLicenceService>;

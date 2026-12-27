import type { PartnerDriver } from "@car-rentals/contracts";
import type { DriverForm } from "../forms/partner";
import type { PartnerDriverGateway } from "../gateways";
import { toCheckView, type CheckView } from "../mappers/check";
import { fingerprint } from "../mappers/fingerprint";
import { toPhoneFields } from "../mappers/phone";

export type PartnerDriverView = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** 0 = no ratings yet. */
  rating: number;
  isOnline: boolean;
  check: CheckView;
  form: DriverForm;
};

function toPartnerDriverView({ driver, documents }: PartnerDriver): PartnerDriverView {
  const { id, name, email, phone, rating, isOnline } = driver;
  return {
    id,
    name,
    email,
    phone,
    rating,
    isOnline,
    check: toCheckView({ type: "DRIVER", id }, driver, documents),
    form: { name, email, ...toPhoneFields(phone) },
  };
}

const toInput = ({ name, email, countryCode, phone }: DriverForm) => ({ name, email, phone: `${countryCode}${phone}` });

export function createPartnerDriverService(gateway: PartnerDriverGateway) {
  return {
    async list(): Promise<PartnerDriverView[]> {
      return (await gateway.listDrivers()).map(toPartnerDriverView);
    },
    async get(driverId: string): Promise<PartnerDriverView> {
      return toPartnerDriverView(await gateway.getDriver(driverId));
    },
    /** The same details again return the same driver, so a retry never adds them twice. */
    async create(form: DriverForm): Promise<{ driverId: string }> {
      const input = toInput(form);
      const { driver } = await gateway.createDriver(input, `driver-${fingerprint(input)}`);
      return { driverId: driver.id };
    },
    /** The email is the login of the driver, so it stays. */
    async update(driverId: string, form: DriverForm): Promise<void> {
      const { name, phone } = toInput(form);
      await gateway.updateDriver(driverId, { name, phone });
    },
  };
}
export type PartnerDriverService = ReturnType<typeof createPartnerDriverService>;

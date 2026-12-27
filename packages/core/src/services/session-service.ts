import type { Role, User, Verification } from "@car-rentals/contracts";
import type { ProfileForm } from "../forms/account";
import { COUNTRY_CODES } from "../forms/auth";
import type { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm, VerifyForm } from "../forms/auth";
import type { SessionGateway } from "../gateways";

export type SessionUserView = { id: string; name: string; firstName: string; email: string; phone: string; role: Role; roleLabel: string };

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  PARTNER: "Partner",
  DRIVER: "Driver",
  ADMIN: "Admin",
  CENTRE_STAFF: "Centre staff",
};

export function toSessionUserView({ id, name, email, phone, role }: User): SessionUserView {
  return { id, name, firstName: name.split(" ")[0] ?? name, email, phone, role, roleLabel: ROLE_LABELS[role] };
}

/** Fills the profile form. "+91 55500 01234" → "+91" and "5550001234". */
export function toProfileForm({ name, phone }: SessionUserView): ProfileForm {
  const number = phone.replace(/\s/g, "");
  const countryCode = COUNTRY_CODES.find((code) => number.startsWith(code)) ?? COUNTRY_CODES[0];
  return { name, countryCode, phone: number.startsWith(countryCode) ? number.slice(countryCode.length) : "" };
}

export function createSessionService(gateway: SessionGateway) {
  return {
    async getUser(): Promise<SessionUserView | null> {
      const user = await gateway.getCurrentUser();
      return user && toSessionUserView(user);
    },
    async login(form: LoginForm): Promise<SessionUserView> {
      return toSessionUserView(await gateway.login(form));
    },
    async updateProfile({ name, countryCode, phone }: ProfileForm): Promise<SessionUserView> {
      return toSessionUserView(await gateway.updateProfile({ name, phone: `${countryCode}${phone}` }));
    },
    logout: (): Promise<void> => gateway.logout(),
    register: ({ name, email, countryCode, phone, password }: RegisterForm): Promise<Verification> =>
      gateway.register({ name, email, phone: `${countryCode}${phone}`, password }),
    async verifyRegistration(verificationId: string, { code }: VerifyForm): Promise<SessionUserView> {
      return toSessionUserView(await gateway.verifyRegistration({ verificationId, code }));
    },
    requestPasswordReset: ({ email }: ForgotPasswordForm): Promise<Verification> => gateway.requestPasswordReset({ email }),
    resetPassword: (verificationId: string, { code, password }: ResetPasswordForm): Promise<void> =>
      gateway.resetPassword({ verificationId, code, password }),
    resendCode: (verificationId: string): Promise<Verification> => gateway.resendCode(verificationId),
  };
}
export type SessionService = ReturnType<typeof createSessionService>;

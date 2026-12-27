import type { Register, Role, User, Verification } from "@car-rentals/contracts";
import type { ProfileForm } from "../forms/account";
import type { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm, VerifyForm } from "../forms/auth";
import type { SessionGateway } from "../gateways";
import { toPhoneFields } from "../mappers/phone";

export type SessionUserView = { id: string; name: string; firstName: string; email: string; phone: string; role: Role; roleLabel: string; blockedReason?: string };

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  PARTNER: "Partner",
  DRIVER: "Driver",
  ADMIN: "Admin",
  CENTRE_STAFF: "Centre staff",
};

export function toSessionUserView(user: User): SessionUserView {
  const { id, name, email, phone, role } = user;
  // Partners and drivers see it on their own pages.
  const blockedReason = user.role === "CUSTOMER" ? user.blockedReason : undefined;
  return { id, name, firstName: name.split(" ")[0] ?? name, email, phone, role, roleLabel: ROLE_LABELS[role], blockedReason };
}

/** Fills the profile form. */
export function toProfileForm({ name, phone }: SessionUserView): ProfileForm {
  return { name, ...toPhoneFields(phone) };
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
    /** A customer, unless the app says something else. */
    register: ({ name, email, countryCode, phone, password }: RegisterForm, accountType?: Register["accountType"]): Promise<Verification> =>
      gateway.register({ name, email, phone: `${countryCode}${phone}`, password, accountType }),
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

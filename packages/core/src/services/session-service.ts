import type { Role, User, Verification } from "@car-rentals/contracts";
import type { ForgotPasswordForm, LoginForm, RegisterForm, ResetPasswordForm, VerifyForm } from "../forms/auth";
import type { SessionGateway } from "../gateways";

export type SessionUserView = { id: string; name: string; firstName: string; email: string; role: Role; roleLabel: string };

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  PARTNER: "Partner",
  DRIVER: "Driver",
  ADMIN: "Admin",
  CENTRE_STAFF: "Centre staff",
};

export function toSessionUserView({ id, name, email, role }: User): SessionUserView {
  return { id, name, firstName: name.split(" ")[0] ?? name, email, role, roleLabel: ROLE_LABELS[role] };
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

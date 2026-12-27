import { z } from "zod";
import { IdSchema } from "./common";

const EmailSchema = z.email().max(254);

/** Country code and number without spaces, e.g. "+915550001234". */
export const PhoneSchema = z.string().regex(/^\+\d{8,15}$/);

export const PasswordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/\d/);

export const VerificationCodeSchema = z.string().regex(/^\d{6}$/);

export const LoginSchema = z.object({ email: EmailSchema, password: z.string().min(1).max(128) });
export type Login = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: EmailSchema,
  phone: PhoneSchema,
  password: PasswordSchema,
  /** Missing = a customer. */
  accountType: z.enum(["CUSTOMER", "PARTNER"]).optional(),
});
export type Register = z.infer<typeof RegisterSchema>;

/** The email can't be changed here: that needs a code sent to the new address. */
export const UpdateProfileSchema = RegisterSchema.pick({ name: true, phone: true });
export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;

/** A code was sent. Its ID holds no personal data, so it may be part of a link. */
export const VerificationSchema = z.object({ verificationId: IdSchema });
export type Verification = z.infer<typeof VerificationSchema>;

export const VerifyCodeSchema = z.object({ verificationId: IdSchema, code: VerificationCodeSchema });
export type VerifyCode = z.infer<typeof VerifyCodeSchema>;

export const RequestPasswordResetSchema = z.object({ email: EmailSchema });
export type RequestPasswordReset = z.infer<typeof RequestPasswordResetSchema>;

export const ResetPasswordSchema = z.object({ ...VerifyCodeSchema.shape, password: PasswordSchema });
export type ResetPassword = z.infer<typeof ResetPasswordSchema>;

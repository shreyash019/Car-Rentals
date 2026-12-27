import { PasswordSchema } from "@car-rentals/contracts";
import { z } from "zod";

// What people type, with messages they can act on. The backend checks everything again.

export const emailField = z.string().trim().min(1, "Enter your email").pipe(z.email("Enter a full email address, like you@example.com"));

export const COUNTRY_CODES = ["+91", "+1"] as const;

export const fullName = z.string().trim().min(2, "Enter your full name").max(100, "This name is too long");
export const phoneFields = {
  countryCode: z.string().min(1, "Choose a code"),
  phone: z.string().regex(/^\d{10}$/, "Enter 10 digits, without spaces"),
};

const newPassword = z
  .string()
  .min(1, "Choose a password")
  .refine((value) => PasswordSchema.safeParse(value).success, {
    message: "Use at least 8 characters with a capital letter, a small letter and a number",
    abort: true,
  });

const passwordsMatch = {
  check: (v: { password: string; confirmPassword: string }) => v.password === v.confirmPassword,
  error: { message: "The passwords don't match", path: ["confirmPassword"] },
};

export const loginFormSchema = z.object({ email: emailField, password: z.string().min(1, "Enter your password") });
export type LoginForm = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    name: fullName,
    email: emailField,
    ...phoneFields,
    password: newPassword,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((accepted) => accepted, "Please accept to continue"),
  })
  .refine(passwordsMatch.check, passwordsMatch.error);
export type RegisterForm = z.infer<typeof registerFormSchema>;

export const verifyFormSchema = z.object({ code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code") });
export type VerifyForm = z.infer<typeof verifyFormSchema>;

export const forgotPasswordFormSchema = z.object({ email: emailField });
export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>;

export const resetPasswordFormSchema = z
  .object({ ...verifyFormSchema.shape, password: newPassword, confirmPassword: z.string() })
  .refine(passwordsMatch.check, passwordsMatch.error);
export type ResetPasswordForm = z.infer<typeof resetPasswordFormSchema>;

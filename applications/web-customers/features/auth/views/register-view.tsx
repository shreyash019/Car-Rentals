import Link from "next/link";
import { Alert, Button, Checkbox, Input, PhoneIcon, Select } from "@car-rentals/ui";
import type { RegisterState } from "../hooks/use-register";
import { AuthCard } from "./auth-card";
import { PasswordField } from "./password-field";

type RegisterViewProps = Omit<RegisterState, "loggedInAs" | "continueHref"> & { isDemo: boolean };

export function RegisterView({
  isDemo,
  countryCodes,
  fields,
  errors,
  formError,
  isBusy,
  isPasswordVisible,
  onTogglePassword,
  onSubmit,
  loginHref,
}: RegisterViewProps) {
  return (
    <AuthCard
      title="Sign up"
      demoNote={isDemo && "Use made-up details. They stay in this browser, and the password is never saved."}
      footer={
        <span>
          Already have an account?{" "}
          <Link href={loginHref} className="link">
            Log in
          </Link>
        </span>
      }
    >
      {/* method="post" keeps the password out of the URL if JavaScript hasn't loaded. */}
      <form method="post" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input {...fields.name} label="Full name" autoComplete="name" error={errors.name} required />
        <Input {...fields.email} label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} required />
        <div className="grid grid-cols-[6.5rem_1fr] gap-2">
          <Select {...fields.countryCode} label="Country" autoComplete="tel-country-code" options={countryCodes} required />
          <Input
            {...fields.phone}
            label="Phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            startIcon={<PhoneIcon />}
            placeholder="5550001234"
            error={errors.phone}
            required
          />
        </div>
        <PasswordField
          label="Password"
          field={fields.password}
          error={errors.password}
          hint="At least 8 characters, with a capital letter, a small letter and a number."
          autoComplete="new-password"
          isVisible={isPasswordVisible}
          onToggle={onTogglePassword}
        />
        <PasswordField
          label="Repeat password"
          field={fields.confirmPassword}
          error={errors.confirmPassword}
          autoComplete="new-password"
          isVisible={isPasswordVisible}
        />
        <Checkbox {...fields.acceptTerms} label="I accept the Privacy Policy and Terms & Conditions" error={errors.acceptTerms} required />
        <Button type="submit" variant="highlight" fullWidth loading={isBusy}>
          Sign up
        </Button>
      </form>
    </AuthCard>
  );
}

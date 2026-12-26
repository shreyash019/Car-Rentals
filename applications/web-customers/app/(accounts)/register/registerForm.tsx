"use client";

import type { FormEvent } from "react";
import {
  Button,
  Checkbox,
  Input,
  PhoneIcon,
  Select,
  toast,
} from "@car-rentals/ui";

const COUNTRY_CODES = [
  { value: "+91", label: "+91" },
  { value: "+1", label: "+1" },
];

const RegisterForm = () => {
  // Sign-up is connected in step F3. Until then, stop the browser from sending the form.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    toast({
      tone: "info",
      title: "Sign-up isn't available yet",
      description: "This is a demo. Your details were not sent or saved.",
    });
  }

  return (
    <div className="flex-1 p-4 sm:p-8">
      <div className="flex justify-center items-center">
        <h1 className="fx-text-3d">Sign Up</h1>
      </div>
      {/* method="post" keeps the password out of the URL if JavaScript hasn't loaded. */}
      <form
        method="post"
        onSubmit={handleSubmit}
        className="space-y-2 lg:space-y-3 2xl:space-y-4"
      >
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          variant="outline"
          required
        />
        <Input
          label="Username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="rentalscar"
          required
        />
        <div className="grid grid-cols-[6.5rem_1fr] gap-2">
          <Select
            label="Country"
            name="countryCode"
            autoComplete="tel-country-code"
            placeholder="Code"
            required
            options={COUNTRY_CODES}
          />
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            startIcon={<PhoneIcon />}
            pattern="[0-9]{10,12}"
            title="10 to 12 digits, numbers only"
            maxLength={12}
            minLength={10}
            placeholder="1234567890"
            required
          />
        </div>
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="Use uppercase and lowercase letters, numbers and symbols."
          required
        />
        <Input
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
        <Checkbox
          name="privacyPolicy"
          label="I accept the Privacy Policy and Terms & Conditions"
          description="I have read the Privacy Policy and Terms & Conditions"
          required
        />
        <Button type="submit" fullWidth variant="highlight">
          Sign Up
        </Button>
        <div className="flex flex-wrap items-center justify-center">
          <Button variant="link">Privacy Policy</Button>
          <Button variant="link">Terms & Conditions</Button>
        </div>
      </form>
    </div>
  );
};

export default RegisterForm;

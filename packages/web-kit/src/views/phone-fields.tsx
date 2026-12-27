import type { UseFormRegisterReturn } from "react-hook-form";
import { Input, PhoneIcon, Select } from "@car-rentals/ui";

type PhoneFieldsProps = {
  countryCodes: { value: string; label: string }[];
  fields: Record<"countryCode" | "phone", UseFormRegisterReturn>;
  error?: string;
  hint?: string;
  /** Example inside the empty field. */
  placeholder?: string;
  /** Default true: the browser may fill in the number of the person who types. */
  isOwn?: boolean;
};

/** Country code and phone number, side by side. */
export function PhoneFields({ countryCodes, fields, error, hint, placeholder, isOwn = true }: PhoneFieldsProps) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-2">
      <Select {...fields.countryCode} label="Country" autoComplete={isOwn ? "tel-country-code" : "off"} options={countryCodes} required />
      <Input
        {...fields.phone}
        label="Phone number"
        type="tel"
        inputMode="numeric"
        autoComplete={isOwn ? "tel-national" : "off"}
        startIcon={<PhoneIcon />}
        placeholder={placeholder}
        hint={hint}
        error={error}
        required
      />
    </div>
  );
}

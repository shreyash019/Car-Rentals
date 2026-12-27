import { COUNTRY_CODES } from "../forms/auth";

/** Fills the two phone fields of a form. "+91 55500 01234" → "+91" and "5550001234". */
export function toPhoneFields(phone: string): { countryCode: string; phone: string } {
  const number = phone.replace(/\s/g, "");
  const countryCode = COUNTRY_CODES.find((code) => number.startsWith(code)) ?? COUNTRY_CODES[0];
  return { countryCode, phone: number.startsWith(countryCode) ? number.slice(countryCode.length) : "" };
}

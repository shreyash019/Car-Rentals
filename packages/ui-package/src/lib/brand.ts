/**
 * ★ BRAND IDENTITY — the one place for the name and the texts about it.
 *
 * The logo is drawn in components/logo.tsx. The browser icon, the phone icon and the
 * share image are files in each app's app/ folder (see "Logo" in the README).
 * Colors live in styles.css (section 1); keep themeColor in sync with --brand-600.
 */
export const BRAND = {
  name: "Car Rentals",
  shortName: "CR",
  tagline: "Rent the right car in minutes",
  description: "Book cars from trusted local partners, with clear prices.",

  /** Browser UI color on phones (address bar). Light = brand blue, dark = page background. */
  themeColor: { light: "#1d4ed8", dark: "#0a0a0a" },
} as const;

export type Brand = typeof BRAND;

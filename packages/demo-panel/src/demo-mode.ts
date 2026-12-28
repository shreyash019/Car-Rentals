import { ROLE_LABELS } from "@car-rentals/core";
import { SAMPLE_ACCOUNTS, SAMPLE_LOGIN } from "@car-rentals/mock-backend";

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

/** Shown on the login pages, so nobody has to type a real password. */
export const DEMO_LOGIN = IS_DEMO ? SAMPLE_LOGIN : undefined;
export type DemoLogin = typeof SAMPLE_LOGIN;

/** One person for each role, to log in with one click. Empty outside the demo. */
export const DEMO_ACCOUNTS = IS_DEMO
  ? SAMPLE_ACCOUNTS.map(({ role, name, email }) => ({ label: `${ROLE_LABELS[role]}: ${name.split(" ")[0]}`, email, password: SAMPLE_LOGIN.password }))
  : [];
export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

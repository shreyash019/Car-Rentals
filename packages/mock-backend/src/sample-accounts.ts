import { USERS } from "./seed";

/** One person for each role, for the login page of the demo. They all use the sample password. */
export const SAMPLE_ACCOUNTS = ["user-1", "user-4", "user-5", "user-6", "user-7"].flatMap((id) =>
  USERS.filter((user) => user.id === id).map(({ role, name, email }) => ({ role, name, email })),
);

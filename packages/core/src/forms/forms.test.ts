import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { registerFormSchema } from "./auth";
import { inspectionFormSchema, toCarRecordFormSchema } from "./centre-desk";
import { cabSearchSchema, hourlySearchSchema, isLocalTime, selfDriveSearchSchema } from "./search";

/** Field → first message. */
function problems(schema: z.ZodType, value: unknown) {
  const result = schema.safeParse(value);
  const found: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) found[issue.path.join(".")] ??= issue.message;
  return found;
}

describe("sign-up form", () => {
  const form = {
    name: "Test Person",
    email: "a@example.com",
    countryCode: "+91",
    phone: "5550001234",
    password: "Secret123",
    confirmPassword: "Secret123",
    acceptTerms: true,
  };
  it("accepts good details", () => expect(problems(registerFormSchema, form)).toEqual({}));
  it("explains each problem", () => {
    const found = problems(registerFormSchema, { ...form, name: " ", email: "a@", phone: "555 000", password: "short", acceptTerms: false });
    expect(Object.keys(found).sort()).toEqual(["acceptTerms", "email", "name", "password", "phone"]);
  });
  it("needs the same password twice", () => {
    expect(problems(registerFormSchema, { ...form, confirmPassword: "Secret124" })).toEqual({ confirmPassword: "The passwords don't match" });
  });
});

describe("search forms", () => {
  it("cab: two different places", () => {
    expect(problems(cabSearchSchema, { pickup: "", drop: "" })).toMatchObject({ pickup: "Choose a pickup place", drop: "Choose a drop place" });
    expect(problems(cabSearchSchema, { pickup: "a", drop: "a" })).toHaveProperty("drop");
  });
  it("hourly: turns text into numbers and checks limits", () => {
    const form = { pickup: "a", start: "2027-01-12T10:00", minutes: "90", km: "40" };
    expect(hourlySearchSchema.parse(form)).toMatchObject({ minutes: 90, km: 40 });
    expect(problems(hourlySearchSchema, { ...form, minutes: "30", km: "abc" })).toEqual({ minutes: "Choose a length from the list", km: "Enter a whole number" });
    expect(problems(hourlySearchSchema, { ...form, km: "" })).toEqual({ km: "Enter the distance you expect to drive" });
  });
  it("hourly: only lengths from the list", () => {
    const accepts = (minutes: string) => hourlySearchSchema.safeParse({ pickup: "a", start: "2027-01-12T10:00", minutes, km: "1" }).success;
    expect(["60", "90", "1440", "2880", "43200"].map(accepts)).toEqual([true, true, true, true, true]);
    expect(["30", "75", "1470", "44640", "x"].map(accepts)).toEqual([false, false, false, false, false]);
  });
  it("refuses times that don't exist", () => {
    expect(isLocalTime("2028-02-29T10:00")).toBe(true);
    for (const text of ["", "2027-02-30T10:00", "2027-13-45T10:00", "2027-01-12T25:00", "2027-01-12", "2027-01-12T10:00Z"]) {
      expect(isLocalTime(text), text).toBe(false);
    }
  });
  it("self-drive: return after pick-up", () => {
    expect(problems(selfDriveSearchSchema, { centre: "", start: "2027-01-12T10:00", end: "2027-01-12T10:00" })).toHaveProperty("end");
    expect(problems(selfDriveSearchSchema, { centre: "", start: "2027-01-12T10:00", end: "2027-01-13T09:00" })).toEqual({});
  });
});

describe("centre desk", () => {
  const record = { km: "24350", fuel: "8", photos: ["front.jpg"], note: "", licenceSeen: true };
  const messages = (result: { error?: { issues: { path: PropertyKey[] }[] } }) => result.error?.issues.map((i) => i.path[0]) ?? [];

  it("needs everything at the handover, and no licence at the return", () => {
    expect(messages(toCarRecordFormSchema().safeParse(record))).toEqual([]);
    expect(messages(toCarRecordFormSchema().safeParse({ km: "", fuel: "", photos: [], note: "", licenceSeen: false }))).toEqual(["km", "fuel", "photos", "licenceSeen"]);
    expect(messages(toCarRecordFormSchema(24_350).safeParse({ ...record, licenceSeen: false }))).toEqual([]);
  });

  it.each(["24349", "12.5", "abc", "-1"])("doesn't take %s km at the return", (km) => {
    expect(messages(toCarRecordFormSchema(24_350).safeParse({ ...record, km }))).toEqual(["km"]);
  });

  it("asks for an amount and a description only for damage", () => {
    const empty = { amount: "", description: "" };
    expect(messages(inspectionFormSchema.safeParse({ damage: "", ...empty }))).toEqual(["damage"]);
    expect(messages(inspectionFormSchema.safeParse({ damage: "NO", ...empty }))).toEqual([]);
    expect(messages(inspectionFormSchema.safeParse({ damage: "YES", ...empty }))).toEqual(["amount", "description"]);
    expect(messages(inspectionFormSchema.safeParse({ damage: "YES", amount: "1200.50", description: "Scratches on the door." }))).toEqual([]);
  });
});

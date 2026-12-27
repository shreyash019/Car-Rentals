import { describe, expect, it } from "vitest";
import { adminFilterSchema, centreFormSchema, offerFormSchema, reasonFormSchema } from "./admin";
import { problemFormSchema } from "./support";

const firstError = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) => result.error?.issues.map((i) => [i.path.join("."), i.message]);

describe("admin forms", () => {
  it("read a link with nothing or nonsense in it", () => {
    expect(adminFilterSchema.parse({})).toEqual({ q: "", show: "", page: 1 });
    expect(adminFilterSchema.parse({ q: " rao ", page: "-3" })).toEqual({ q: "rao", show: "", page: 1 });
  });

  it("need a real reason", () => {
    expect(reasonFormSchema.safeParse({ reason: "   no     " }).success).toBe(false);
    expect(reasonFormSchema.parse({ reason: "  The photo is blurred.  " }).reason).toBe("The photo is blurred.");
  });

  it("need a closing time after the opening time", () => {
    const centre = { name: "Centre", address: "1 Street", countryCode: "+91", phone: "5550001111", opensAt: "10:00", closesAt: "09:00" };
    expect(firstError(centreFormSchema.safeParse(centre))).toEqual([["closesAt", "Choose a time after the opening time"]]);
  });

  it("accept an offer code in small letters, and explain each wrong field", () => {
    const offer = { code: "summer15", mode: "CAB", discount: "15", maxDiscount: "200", endsOn: "2027-02-01" };
    expect(offerFormSchema.parse(offer).code).toBe("SUMMER15");
    const wrong = firstError(offerFormSchema.safeParse({ code: "a b", mode: "", discount: "60", maxDiscount: "x", endsOn: "" }));
    expect(new Set(wrong?.map(([path]) => path))).toEqual(new Set(["code", "mode", "discount", "maxDiscount", "endsOn"]));
  });

  it("ask what a problem is about", () => {
    expect(firstError(problemFormSchema.safeParse({ topic: "", text: "short" }))).toEqual(
      expect.arrayContaining([["topic", "Choose what it is about"], ["text", "Tell us what happened, in at least 10 characters"]]),
    );
  });
});

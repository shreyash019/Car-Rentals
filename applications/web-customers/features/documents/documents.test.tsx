import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { DrivingLicence } from ".";

const logIn = (name: string) => services.session.login({ email: `${name}@example.com`, password: "Demo@1234" });
const show = (href = "/account/documents") => renderAt(href, <DrivingLicence />);

afterEach(() => vi.restoreAllMocks());

describe("driving licence", () => {
  it("shows an approved licence and leads to the cars", async () => {
    await logIn("priya");
    show();
    expect(await screen.findByText("Your licence is approved")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find a car" }).getAttribute("href")).toBe("/self-drive");
    expect(screen.queryByRole("button", { name: "Send licence" })).toBeNull();
  });

  it("goes back only to pages of this site", async () => {
    await logIn("priya");
    const back = show("/account/documents?next=%2Fself-drive%2Fvehicle-1");
    expect((await screen.findByRole("link", { name: "Back to your car" })).getAttribute("href")).toBe("/self-drive/vehicle-1");
    back.unmount();
    show("/account/documents?next=https%3A%2F%2Fbad.example");
    expect(await screen.findByRole("link", { name: "Find a car" })).toBeTruthy();
  });

  it("explains a rejection, asks for a file, and sends only its name", async () => {
    await logIn("nisha");
    const submit = vi.spyOn(services.licence, "submit");
    show();
    expect(await screen.findByText("The photo is blurred. Please upload a clear one.")).toBeTruthy();
    const send = screen.getByRole("button", { name: "Send licence" });
    await userEvent.click(send);
    expect(await screen.findByText("Choose a file of up to 5 MB")).toBeTruthy();
    const field = screen.getByLabelText(/Photo or scan/);
    expect(document.activeElement).toBe(field);

    await userEvent.upload(field, new File(["x"], "licence.png", { type: "image/png" }));
    await userEvent.click(send);
    expect(await screen.findByText("We have your licence")).toBeTruthy();
    expect(submit).toHaveBeenCalledExactlyOnceWith("licence.png");
    expect(screen.getByText(/licence\.png/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send licence" })).toBeNull();
  });
});

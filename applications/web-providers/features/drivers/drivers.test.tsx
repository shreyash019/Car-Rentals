import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { DriverDetails, DriverForm, DriverList } from ".";

beforeEach(async () => void (await services.session.login({ email: "partner1@example.com", password: "Demo@1234" })));

describe("drivers of a partner", () => {
  it("lists them, and who is online", async () => {
    renderAt("/drivers", <DriverList />);
    expect(await screen.findByRole("link", { name: "Arjun Das" })).toBeTruthy();
    expect(screen.getAllByText("Online")).toHaveLength(3);
    expect(screen.getByText("Being checked")).toBeTruthy();
  });

  it("adds one, and explains an email that is used", async () => {
    renderAt("/drivers/new", <DriverForm />);
    await userEvent.type(screen.getByLabelText(/^Full name/), "Nila Roy");
    const email = screen.getByLabelText(/^Email/);
    await userEvent.type(email, "arjun@example.com");
    await userEvent.type(screen.getByLabelText(/^Phone number/), "5550001111");
    await userEvent.click(screen.getByRole("button", { name: "Add driver" }));
    expect(await screen.findByText(/This email already has an account/)).toBeTruthy();
    await userEvent.clear(email);
    await userEvent.type(email, "nila@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Add driver" }));
    await waitFor(() => expect(address()).toMatch(/^\/drivers\/driver-\d+$/), { timeout: 4000 });
    expect((await services.partnerDrivers.list())[0]).toMatchObject({ name: "Nila Roy", check: { canEdit: true } });
  });

  it("changes only the phone number of an approved driver", async () => {
    renderAt("/drivers/driver-5", <DriverDetails driverId="driver-5" />);
    await userEvent.click(await screen.findByRole("button", { name: "Change phone number" }));
    expect(screen.getByLabelText<HTMLInputElement>(/^Full name/).readOnly).toBe(true);
    const phone = screen.getByLabelText(/^Phone number/);
    await userEvent.clear(phone);
    await userEvent.type(phone, "5550009999");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("+915550009999")).toBeTruthy();
  });

  it("can't change a driver who is being checked", async () => {
    renderAt("/drivers/driver-13", <DriverDetails driverId="driver-13" />);
    expect(await screen.findByText("We're checking this driver")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Change/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Send for a check" })).toBeNull();
  });
});

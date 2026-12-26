import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { address } from "@/test/navigation";
import { renderAt } from "@/test/render";
import { SiteHeader } from ".";

describe("site header", () => {
  it("sends people to log in and brings them back", async () => {
    await services.session.logout();
    renderAt("/cab?pickup=station&drop=market", <SiteHeader />);
    const login = await screen.findByRole("link", { name: "Log in" });
    expect(login.getAttribute("href")).toBe("/login?next=%2Fcab%3Fpickup%3Dstation%26drop%3Dmarket");
    expect(screen.getByRole("link", { name: "Cab" }).getAttribute("aria-current")).toBe("page");
  });

  it("logs out from the account menu", async () => {
    await services.session.login({ email: "priya@example.com", password: "Demo@1234" });
    renderAt("/hourly", <SiteHeader />);
    await userEvent.click(await screen.findByRole("button", { name: /Priya/ }));
    // The sample customer has a trip that is still going on.
    expect((await screen.findByRole("menuitem", { name: "Current trip" })).getAttribute("href")).toBe("/bookings/booking-3/track");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Log out" }));
    expect(await screen.findByRole("link", { name: "Log in" })).toBeTruthy();
    await waitFor(() => expect(address()).toBe("/"));
    expect(await services.session.getUser()).toBeNull();
  });
});

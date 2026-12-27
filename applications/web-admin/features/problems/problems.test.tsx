import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { History } from "@/features/history";
import { Overview } from "@/features/overview";
import { services } from "@/lib/services";
import { Problem, ProblemList } from ".";

beforeEach(async () => void (await services.session.login({ email: "admin@example.com", password: "Demo@1234" })));

it("shows on the start page what needs an admin", async () => {
  renderAt("/", <Overview />);
  // Aman has reported a problem, and has sent a licence.
  const links = await screen.findAllByRole("link", { name: "Aman Gupta" });
  expect(links.map((link) => link.getAttribute("href"))).toContain("/support/problem-2");
  expect(screen.getByText("Cars that are late (1)")).toBeTruthy();
});

it("answers and closes a problem, and writes both down", async () => {
  const list = renderAt("/support?show=OPEN", <ProblemList />);
  expect((await screen.findByRole("link", { name: "Aman Gupta" })).getAttribute("href")).toBe("/support/problem-2");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  list.unmount();

  renderAt("/support/problem-2", <Problem problemId="problem-2" />);
  await userEvent.click(await screen.findByRole("button", { name: "Send answer" }));
  expect(await screen.findByText("Write a message first")).toBeTruthy();
  await userEvent.type(screen.getByLabelText(/^Answer/), "We check it today.");
  await userEvent.click(screen.getByRole("button", { name: "Send answer" }));
  expect(await screen.findByText("Answered")).toBeTruthy();
  await waitFor(() => expect(screen.getByLabelText(/^Answer/)).toHaveProperty("value", ""));
  expect(screen.getByText("We check it today.")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Close this problem" }));
  expect(await screen.findByText(/^This problem is closed/)).toBeTruthy();

  renderAt("/audit", <History />);
  expect(await screen.findByText("Closed a problem", { selector: "strong" })).toBeTruthy();
  expect(screen.getAllByText("Answered a problem", { selector: "strong" }).length).toBeGreaterThan(0);
});

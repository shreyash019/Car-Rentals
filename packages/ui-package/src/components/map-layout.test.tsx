import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { MapLayout } from "../index";

it("reads the panel and its button before the map", () => {
  const { container } = render(
    <MapLayout map={<p>Map</p>} action={<button>Book</button>}>
      <h1>Your trip</h1>
    </MapLayout>,
  );
  expect(container.textContent).toBe("Your tripBookMap");
});

it("has no empty bar without a button", () => {
  const { container } = render(<MapLayout map={<p>Map</p>}>Panel</MapLayout>);
  expect(screen.queryByRole("button")).toBeNull();
  expect(container.querySelector(".sticky.bottom-0")).toBeNull();
});

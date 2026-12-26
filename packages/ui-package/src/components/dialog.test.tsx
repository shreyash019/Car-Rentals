import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button, ConfirmDialog, Dialog, TriggerButton } from "..";

function UseOnce() {
  const [isUsed, setIsUsed] = useState(false);
  return <Button disabled={isUsed} onClick={() => setIsUsed(true)}>Use once</Button>;
}

describe("dialogs keep the keyboard working", () => {
  it("when a button inside turns itself off", async () => {
    render(<Dialog title="Panel" trigger={<TriggerButton>Open</TriggerButton>}><UseOnce /></Dialog>);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.click(screen.getByRole("button", { name: "Use once" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog")));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("when a confirmed action fails and the dialog stays open", async () => {
    render(
      <ConfirmDialog
        title="Cancel trip?"
        confirmLabel="Cancel trip"
        trigger={<TriggerButton>Open</TriggerButton>}
        onConfirm={() => Promise.reject(new Error("offline"))}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel trip" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("alertdialog")));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "./switch";

describe("Switch", () => {
  it("exposes role=switch, toggles via Radix Switch, and respects disabled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    const { rerender } = render(
      <Switch
        checked={false}
        onCheckedChange={onCheckedChange}
        aria-label="Bật AI Tutor"
      />
    );

    const toggle = screen.getByRole("switch", { name: "Bật AI Tutor" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(toggle.className).toContain("h-11");

    await user.click(toggle);
    assert.deepEqual(onCheckedChange.mock.calls, [[true]]);

    rerender(
      <Switch
        checked
        disabled
        onCheckedChange={onCheckedChange}
        aria-label="Bật AI Tutor"
      />
    );
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(toggle).toBeDisabled();
  });
});

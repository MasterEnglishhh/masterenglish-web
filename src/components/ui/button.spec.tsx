import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "./button";

describe("Button", () => {
  it("defaults to type='button' and triggers click handler unless disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <>
        <Button onClick={onClick}>Lưu thay đổi</Button>
        <Button type="submit" variant="lime" size="lg" disabled>
          Đang khóa
        </Button>
      </>
    );

    const active = screen.getByRole("button", { name: "Lưu thay đổi" });
    assert.equal(active.getAttribute("type"), "button");
    await user.click(active);
    assert.equal(onClick.mock.calls.length, 1);

    const disabledBtn = screen.getByRole("button", { name: "Đang khóa" });
    assert.equal(disabledBtn.getAttribute("type"), "submit");
    expect(disabledBtn).toBeDisabled();
    expect(disabledBtn.className).toContain("bg-lime");
  });

  it("exposes buttonVariants for server/link styling parity", () => {
    const cls = buttonVariants({ variant: "secondary", size: "sm" });
    expect(cls).toContain("bg-white");
    expect(cls).toContain("rounded-pill");
  });
});

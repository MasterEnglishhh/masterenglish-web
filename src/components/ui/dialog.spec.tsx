import assert from "node:assert/strict";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "./dialog";

describe("Dialog invariants", () => {
  it("closes on Escape and backdrop click when not busy, and blocks both when busy", () => {
    const onCloseIdle = vi.fn();
    const { rerender } = render(
      <Dialog title="Chỉnh sửa" kicker="Cấu hình" onClose={onCloseIdle}>
        <input aria-label="Tên" />
      </Dialog>
    );

    const dialog = screen.getByRole("dialog", { name: "Chỉnh sửa" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    fireEvent.keyDown(dialog, { key: "Escape" });
    assert.equal(onCloseIdle.mock.calls.length, 1);

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    assert.equal(onCloseIdle.mock.calls.length, 2);

    fireEvent.pointerDown(dialog);
    fireEvent.click(dialog);
    assert.equal(onCloseIdle.mock.calls.length, 3);

    const onCloseBusy = vi.fn();
    rerender(
      <Dialog title="Đang lưu" busy onClose={onCloseBusy}>
        <input aria-label="Tên" />
      </Dialog>
    );

    const busyDialog = screen.getByRole("dialog", { name: "Đang lưu" });
    fireEvent.keyDown(busyDialog, { key: "Escape" });
    fireEvent(busyDialog, new Event("cancel", { cancelable: true }));
    fireEvent.pointerDown(busyDialog);
    fireEvent.click(busyDialog);
    assert.equal(onCloseBusy.mock.calls.length, 0);
  });

  it("does not close when dragging text selection from inside an input out onto the backdrop", () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Biểu mẫu" onClose={onClose}>
        <input aria-label="Ghi chú" />
      </Dialog>
    );

    const dialog = screen.getByRole("dialog", { name: "Biểu mẫu" });
    const input = screen.getByLabelText("Ghi chú");

    fireEvent.pointerDown(input);
    fireEvent.mouseDown(input);
    fireEvent.click(dialog);

    assert.equal(onClose.mock.calls.length, 0);
  });

  it("restores focus to the opener button when unmounted", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Mở hộp thoại
          </button>
          {open && (
            <Dialog title="Xác nhận" onClose={() => setOpen(false)}>
              <button type="button" onClick={() => setOpen(false)}>
                Đóng lại
              </button>
            </Dialog>
          )}
        </div>
      );
    }

    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Mở hộp thoại" });
    opener.focus();
    assert.equal(document.activeElement, opener);

    fireEvent.click(opener);
    const closeBtn = screen.getByRole("button", { name: "Đóng lại" });
    closeBtn.focus();
    fireEvent.click(closeBtn);

    assert.equal(screen.queryByRole("dialog"), null);
    assert.equal(document.activeElement, opener);
  });
});

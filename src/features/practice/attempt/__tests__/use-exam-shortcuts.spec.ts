import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { describe, it } from "vitest";
import type { ExamUnit } from "../../shared/model/exam-units";
import { useExamShortcuts } from "../hooks/use-exam-shortcuts";

describe("useExamShortcuts", () => {
  it("exam shortcuts work on focused radios and respect text entry", () => {
    const calls: unknown[] = [];
    const currentUnit = {
      id: "u1",
      partNumber: 1,
      questions: [
        { snapshotId: "q1", options: [] },
        { snapshotId: "q2", options: [{ optionId: "a" }, { optionId: "b" }] },
      ],
    } as unknown as ExamUnit;

    const { unmount } = renderHook(() =>
      useExamShortcuts({
        enabled: true,
        unitIndex: 1,
        currentUnit,
        focusedQuestionId: "q2",
        onGoToUnit: (i) => calls.push(i),
        onToggleFlag: (id) => calls.push(id),
        onSelect: (...args) => calls.push(args),
      })
    );

    const radio = document.createElement("input");
    radio.type = "radio";
    const textInput = document.createElement("input");
    textInput.type = "text";
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const editable = document.createElement("div");
    Object.defineProperty(editable, "isContentEditable", { value: true });
    document.body.append(radio, textInput, textarea, select, editable);

    function press(
      key: string,
      target: HTMLElement,
      extra: KeyboardEventInit = {}
    ) {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...extra,
      });
      act(() => {
        target.dispatchEvent(event);
      });
      return event.defaultPrevented;
    }

    try {
      assert.equal(press("f", radio), true);
      assert.equal(press("b", radio), true);
      assert.equal(press("1", radio), true);
      assert.equal(press("ArrowRight", radio), true);
      assert.equal(press("ArrowLeft", radio), true);
      assert.deepEqual(calls, ["q2", ["q2", "b"], ["q2", "a"], 2, 0]);
      for (const target of [textInput, textarea, select, editable]) {
        assert.equal(press("f", target), false);
      }
      assert.equal(press("f", radio, { ctrlKey: true }), false);
      assert.equal(press("f", radio, { repeat: true }), false);
      assert.equal(calls.length, 5);
    } finally {
      unmount();
      radio.remove();
      textInput.remove();
      textarea.remove();
      select.remove();
      editable.remove();
    }
  });
});

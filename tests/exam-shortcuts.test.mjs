import test from "node:test";
import assert from "node:assert/strict";
import { loadHook, mountHook, act } from "./helpers/load-hook.mjs";

test("exam shortcuts work on focused radios and respect text entry", async () => {
  const original = globalThis.window;
  let listener;
  globalThis.window = {
    addEventListener: (_, fn) => {
      listener = fn;
    },
    removeEventListener: () => {},
  };
  const calls = [];
  const useExamShortcuts = loadHook(
    "src/features/practice/attempt/use-exam-shortcuts.ts",
    "useExamShortcuts"
  );
  const fixture = await mountHook(
    () =>
      useExamShortcuts({
        enabled: true,
        unitIndex: 1,
        focusedQuestionId: "q2",
        currentUnit: {
          questions: [
            { snapshotId: "q1", options: [] },
            {
              snapshotId: "q2",
              options: [{ optionId: "a" }, { optionId: "b" }],
            },
          ],
        },
        onGoToUnit: (i) => calls.push(i),
        onToggleFlag: (id) => calls.push(id),
        onSelect: (...args) => calls.push(args),
      }),
    {}
  );
  function press(key, target, extra = {}) {
    let prevented = false;
    listener({
      key,
      target,
      preventDefault: () => {
        prevented = true;
      },
      ...extra,
    });
    return prevented;
  }
  try {
    await act(async () => {
      const radio = { tagName: "INPUT", type: "radio" };
      assert.equal(press("f", radio), true);
      assert.equal(press("b", radio), true);
      assert.equal(press("1", radio), true);
      assert.equal(press("ArrowRight", radio), true);
      assert.equal(press("ArrowLeft", radio), true);
      assert.deepEqual(calls, ["q2", ["q2", "b"], ["q2", "a"], 2, 0]);
      for (const target of [
        { tagName: "INPUT", type: "text" },
        { tagName: "TEXTAREA" },
        { tagName: "SELECT" },
        { isContentEditable: true },
      ]) {
        assert.equal(press("f", target), false);
      }
      assert.equal(press("f", radio, { ctrlKey: true }), false);
      assert.equal(press("f", radio, { repeat: true }), false);
      assert.equal(calls.length, 5);
    });
  } finally {
    await fixture.close();
    globalThis.window = original;
  }
});

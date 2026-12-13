import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { useSlidingIndicator } from "@/hooks/use-sliding-indicator";
test("useSlidingIndicator bọc scrollIntoView trong requestAnimationFrame và hủy khi unmount", async () => {
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;

  const scrollCalls = [];
  const rafQueue = new Map();
  const cancelledIds = [];
  let nextId = 1;

  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false });
  globalThis.requestAnimationFrame = (cb) => {
    const id = nextId++;
    rafQueue.set(id, cb);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    cancelledIds.push(id);
    rafQueue.delete(id);
  };

  const activeEl = {
    offsetParent: {},
    offsetWidth: 80,
    offsetHeight: 36,
    offsetLeft: 12,
    offsetTop: 4,
    scrollIntoView: (opts) => scrollCalls.push(opts),
  };
  const container = {
    dataset: { slideReady: "true" },
    querySelector: () => activeEl,
    removeAttribute: () => {},
  };
  const indicator = { style: {} };

  const fixture = renderHook(
    (props) =>
      useSlidingIndicator(
        { current: container },
        { current: indicator },
        props.activeKey,
        { scrollIntoView: true }
      ),
    { initialProps: { activeKey: "tab-1" } }
  );

  try {
    assert.equal(
      scrollCalls.length,
      0,
      "Không được gọi scrollIntoView đồng bộ trong useLayoutEffect"
    );
    assert.equal(rafQueue.size, 1, "Phải xếp lịch scrollIntoView qua rAF");

    const [[firstId, firstCb]] = [...rafQueue.entries()];
    await act(async () => {
      rafQueue.delete(firstId);
      firstCb(0);
    });
    assert.deepEqual(scrollCalls, [
      { block: "nearest", inline: "nearest", behavior: "smooth" },
    ]);

    await act(async () => fixture.rerender({ activeKey: "tab-2" }));
    assert.equal(rafQueue.size, 1, "Đổi activeKey phải xếp lịch rAF mới");
    const [pendingId] = [...rafQueue.keys()];

    await fixture.unmount();
    assert.ok(
      cancelledIds.includes(pendingId),
      "Unmount trước khi rAF chạy phải gọi cancelAnimationFrame"
    );
  } finally {
    vi.restoreAllMocks();
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
  }
});

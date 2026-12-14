import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { useCountdownClock } from "./use-countdown-clock";

describe("useCountdownClock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("counts down to a future moment as time passes, never below zero", () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const { result, rerender } = renderHook(
      ({ keepTicking, blockedUntil }) =>
        useCountdownClock(keepTicking, blockedUntil),
      { initialProps: { keepTicking: false, blockedUntil: 0 } }
    );

    const until = 1_000_000 + 3_000;
    rerender({ keepTicking: false, blockedUntil: until });
    assert.equal(result.current.remaining(until), 3);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    assert.equal(result.current.remaining(until), 2);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    assert.equal(result.current.remaining(until), 0);
  });

  it("syncNow makes a freshly set moment show its full length immediately", () => {
    vi.useFakeTimers({ now: 2_000_000 });
    const { result } = renderHook(() => useCountdownClock(false, 0));

    act(() => {
      vi.advanceTimersByTime(400);
    });
    let until = 0;
    act(() => {
      until = result.current.syncNow() + 30_000;
    });
    assert.equal(result.current.remaining(until), 30);
  });

  it("it does not tick when nothing is pending, and ticks while keepTicking is on", () => {
    vi.useFakeTimers({ now: 3_000_000 });
    const idle = renderHook(() => useCountdownClock(false, 0));
    const untilIdle = Date.now() + 10_000;
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    assert.equal(
      idle.result.current.remaining(untilIdle),
      10,
      "an idle clock stays frozen"
    );
    idle.unmount();

    const running = renderHook(() => useCountdownClock(true, 0));
    const untilRunning = Date.now() + 10_000;
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    assert.equal(
      running.result.current.remaining(untilRunning),
      6,
      "a running clock advances"
    );
  });

  it("stops the interval once blockedUntil expires when keepTicking is false", () => {
    vi.useFakeTimers({ now: 4_000_000 });
    const clearSpy = vi.spyOn(globalThis, "clearInterval");
    renderHook(() => useCountdownClock(false, 4_000_000 + 2_000));

    const beforeExpire = clearSpy.mock.calls.length;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    assert.equal(
      clearSpy.mock.calls.length,
      beforeExpire,
      "interval keeps running before expiry"
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    assert.ok(
      clearSpy.mock.calls.length > beforeExpire,
      "interval clears itself on expiry"
    );
  });
});

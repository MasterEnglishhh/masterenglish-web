import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { useApiResource } from "@/hooks/use-api-resource";
test("resource ignores stale responses and retries a failed load", async () => {
  let resolveOld;
  const old = new Promise((resolve) => {
    resolveOld = resolve;
  });
  vi.spyOn(
    await import("@/lib/http/http"),
    "apiErrorMessage"
  ).mockImplementation(() => "Lỗi tải");
  const fresh = async () => ({ ok: true, data: { id: "fresh" }, status: 200 });
  const fixture = renderHook(({ load }) => useApiResource(load), {
    initialProps: { load: () => old },
  });
  try {
    await act(async () => fixture.rerender({ load: fresh }));
    assert.equal(fixture.result.current.data.id, "fresh");
    await act(async () =>
      resolveOld({ ok: true, data: { id: "old" }, status: 200 })
    );
    assert.equal(fixture.result.current.data.id, "fresh");
    let fails = true;
    const retryLoad = async () =>
      fails
        ? { ok: false, status: 503, reason: "http", problem: null }
        : fresh();
    await act(async () => fixture.rerender({ load: retryLoad }));
    assert.equal(fixture.result.current.error, "Lỗi tải");
    fails = false;
    await act(async () => fixture.result.current.reload());
    assert.equal(fixture.result.current.error, null);
    assert.equal(fixture.result.current.data.id, "fresh");
  } finally {
    await fixture.unmount();
  }
});

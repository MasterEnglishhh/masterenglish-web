import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import * as resource from "@/hooks/use-api-resource";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach } from "vitest";
afterEach(() => vi.restoreAllMocks());
import { runTimedWorkers } from "../scripts/acceptance/backend-soak.mjs";

const ok = (data) => ({ ok: true, status: 200, data });

test("content returns to the last valid page after an item leaves the filter", async () => {
  let first = true;
  const { useAdminContent: useContent } =
    await import("@/features/admin/content/hooks/use-admin-content");
  const api = await import("@/features/admin/content/api/content.api");
  const mocks = {
    fetchContentItems: async () => ({
      ok: true,
      data: first
        ? { items: [{ id: "last" }], totalItems: 11, totalPages: 2 }
        : { items: [], totalItems: 10, totalPages: 1 },
    }),
  };
  for (const [key, fn] of Object.entries(mocks))
    vi.spyOn(key === "useApiResource" ? resource : api, key).mockImplementation(
      fn
    );
  const content = renderHook(useContent, { initialProps: {} });
  await act(async () => {});
  try {
    await act(async () =>
      content.result.current.setFilters({
        ...content.result.current.filters,
        page: 2,
      })
    );
    await act(async () => content.result.current.refreshContent());
    first = false;
    await act(async () => content.result.current.refreshContent());
    assert.equal(content.result.current.filters.page, 1);
    assert.equal(content.result.current.totalPages, 1);
  } finally {
    await content.unmount();
  }
});

test("a failed unread count does not block the feed", async () => {
  let loader;
  const { useLearnerNotifications: useNotifications } =
    await import("@/features/notifications/learner/use-learner-notifications");
  const api = await import("@/features/notifications/shared/notifications.api");
  const mocks = {
    useApiResource: (load) => {
      loader = load;
      return { reload() {} };
    },
    fetchNotifications: async () =>
      ok({ items: [{ id: "notice" }], totalPages: 1 }),
    fetchUnreadCount: async () => ({ ok: false, status: 503 }),
  };
  for (const [key, fn] of Object.entries(mocks))
    vi.spyOn(key === "useApiResource" ? resource : api, key).mockImplementation(
      fn
    );
  const notifications = renderHook(() => useNotifications({ page: 0 }));
  await act(async () => {});
  try {
    const result = await loader(new AbortController().signal);
    assert.equal(result.ok, true);
    assert.equal(result.data.count, null);
    assert.equal(result.data.feed.items.length, 1);
  } finally {
    await notifications.unmount();
  }
});

test("reloading grammar progress never sends a write", async () => {
  let loader;
  let writes = [];
  const { useGrammarLesson: useLesson } =
    await import("@/features/grammar/hooks/use-grammar-lesson");
  const api = await import("@/features/grammar/grammar.api");
  const mocks = {
    useApiResource: (load) => {
      loader = load;
      return { reload() {} };
    },
    fetchLesson: async () => ok({ id: "lesson" }),
    fetchLessonProgress: async () =>
      ok([{ lessonId: "lesson", state: "IN_PROGRESS" }]),
    updateLessonProgress: async (id, state) => {
      writes.push({ id, state });
      return ok({ lessonId: id, state });
    },
  };
  for (const [key, fn] of Object.entries(mocks))
    vi.spyOn(key === "useApiResource" ? resource : api, key).mockImplementation(
      fn
    );
  const lesson = renderHook(() => useLesson("lesson"), { initialProps: {} });
  await act(async () => {});
  try {
    await loader(new AbortController().signal);
    await loader(new AbortController().signal);
    assert.equal(writes.length, 0);
  } finally {
    await lesson.unmount();
  }
});

test("opening a new grammar lesson starts once; reload and completion do not restart it", async () => {
  const writes = [];
  let progress = [];

  const { useGrammarLesson: useLesson } =
    await import("@/features/grammar/hooks/use-grammar-lesson");
  const api = await import("@/features/grammar/grammar.api");
  const mocks = {
    fetchLesson: async () => ok({ id: "lesson" }),
    fetchLessonProgress: async () => ok(progress),
    updateLessonProgress: async (id, state) => {
      writes.push(state);
      const current = { lessonId: id, state };
      progress = [current];
      return ok(current);
    },
  };
  for (const [key, fn] of Object.entries(mocks))
    vi.spyOn(key === "useApiResource" ? resource : api, key).mockImplementation(
      fn
    );
  const fixture = renderHook(() => useLesson("lesson"), { initialProps: {} });
  await act(async () => {});
  try {
    assert.deepEqual(writes, ["IN_PROGRESS"]);
    assert.equal(fixture.result.current.isSaving, false);
    await act(async () => fixture.result.current.reload());
    assert.deepEqual(writes, ["IN_PROGRESS"]);
    await act(async () => fixture.result.current.complete());
    assert.deepEqual(writes, ["IN_PROGRESS", "COMPLETED"]);
    assert.equal(fixture.result.current.data.progress.state, "COMPLETED");
  } finally {
    await fixture.unmount();
  }
});

test("a stopped heartbeat releases the study lock for another tab", async () => {
  const original = {
    document: Object.getOwnPropertyDescriptor(globalThis, "document"),
    navigator: Object.getOwnPropertyDescriptor(globalThis, "navigator"),
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
  let held = false,
    tick;
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      locks: {
        async request(_name, _options, action) {
          if (held) return action(null);
          held = true;
          try {
            return await action({});
          } finally {
            held = false;
          }
        },
      },
    },
  });
  globalThis.setInterval = (callback) => {
    tick = callback;
    return 1;
  };
  globalThis.clearInterval = () => {};
  const { useStudySession: useStudy } =
    await import("@/features/learning/use-study-session");
  const api = await import("@/features/learning/study-session.api");
  const mocks = {
    startStudySession: async () =>
      ok({ sessionId: "s", creditToken: "t", version: 0 }),
    heartbeatStudySession: async () => ({ ok: false, status: 503 }),
    closeStudySession: async () => ok({}),
  };
  for (const [key, fn] of Object.entries(mocks))
    vi.spyOn(key === "useApiResource" ? resource : api, key).mockImplementation(
      fn
    );
  let study, second;
  try {
    study = renderHook(() => useStudy("LESSON", "one"), { initialProps: {} });
    await act(async () => {});
    assert.equal(held, true);
    await act(async () => tick());
    assert.equal(held, false);
    second = renderHook(() => useStudy("LESSON", "two"), { initialProps: {} });
    await act(async () => {});
    assert.equal(held, true);
    assert.equal(second.result.current.warning, null);
  } finally {
    if (second) await second.unmount();
    if (study) await study.unmount();
    for (const key of ["document", "navigator"]) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
    globalThis.setInterval = original.setInterval;
    globalThis.clearInterval = original.clearInterval;
  }
});

test("soak returns at the deadline even if a flow ignores abort", async () => {
  let releaseFlow;
  const controller = new AbortController();
  const run = runTimedWorkers(
    1,
    5,
    () =>
      new Promise((resolve) => {
        releaseFlow = resolve;
      }),
    controller,
    10
  );
  const observed = await Promise.race([
    run.then(
      () => "finished",
      () => "rejected"
    ),
    delay(60, "still pending"),
  ]);
  assert.equal(observed, "rejected");
  releaseFlow();
  await run.catch(() => {});
});

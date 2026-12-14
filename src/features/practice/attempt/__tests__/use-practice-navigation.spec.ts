import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { usePracticeNavigation } from "../hooks/use-practice-navigation";

const routes: string[] = [];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: (url: string) => routes.push(url) }),
}));

function createBrowserHistoryWindow(
  entries: { href: string; state: unknown }[],
  initialIndex = entries.length - 1
) {
  let index = initialIndex;
  const listeners = new Map<
    string,
    Array<{ fn: EventListener; capture: boolean }>
  >();
  const pushed: Array<{
    state: unknown;
    title: string;
    url?: string | URL | null;
  }> = [];
  let backCalls = 0;
  let routerPopped = 0;

  const dispatch = (event: Event) => {
    let stoppedImmediate = false;
    event.stopImmediatePropagation = () => {
      stoppedImmediate = true;
    };
    const list = [...(listeners.get(event.type) ?? [])];
    for (const entry of list.filter((e) => e.capture)) {
      if (stoppedImmediate) break;
      entry.fn(event);
    }
    for (const entry of list.filter((e) => !e.capture)) {
      if (stoppedImmediate) break;
      entry.fn(event);
    }
    return !event.defaultPrevented;
  };

  const win = {
    location: { href: entries[index].href },
    history: {
      get state() {
        return entries[index].state;
      },
      pushState(state: unknown, title: string, url?: string | URL | null) {
        const href = new URL(String(url ?? ""), win.location.href).href;
        entries.splice(index + 1);
        entries.push({ href, state });
        index = entries.length - 1;
        win.location.href = href;
        pushed.push({ state, title, url });
      },
      back() {
        backCalls++;
        if (index > 0) {
          index--;
          win.location.href = entries[index].href;
          dispatch(new Event("popstate"));
        }
      },
    },
    addEventListener(
      type: string,
      fn: EventListener,
      options?: boolean | AddEventListenerOptions
    ) {
      const capture =
        typeof options === "boolean" ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      list.push({ fn, capture });
      listeners.set(type, list);
    },
    removeEventListener(
      type: string,
      fn: EventListener,
      options?: boolean | EventListenerOptions
    ) {
      const capture =
        typeof options === "boolean" ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((entry) => entry.fn !== fn || entry.capture !== capture)
      );
    },
    dispatchEvent: dispatch,
    jumpHash(hash: string, state: unknown = null) {
      const url = new URL(win.location.href);
      url.hash = hash;
      entries.splice(index + 1);
      entries.push({ href: url.href, state });
      index = entries.length - 1;
      win.location.href = url.href;
      dispatch(new Event("hashchange"));
    },
    traverseTo(targetIndex: number) {
      index = targetIndex;
      win.location.href = entries[index].href;
      dispatch(new Event("popstate"));
    },
    get pushed() {
      return pushed;
    },
    get backCalls() {
      return backCalls;
    },
    get routerPopped() {
      return routerPopped;
    },
    markRouterPopped() {
      routerPopped++;
    },
  };
  return win;
}

describe("usePracticeNavigation", () => {
  afterEach(() => {
    routes.length = 0;
  });

  it("liên kết nội bộ phải xác nhận trước khi bỏ đáp án chưa lưu; neo câu hỏi vẫn dùng được", () => {
    const anchor = document.createElement("a");
    document.body.appendChild(anchor);
    const prevHref = window.location.href;
    window.history.replaceState(null, "", "/learn/practice?attempt=a");

    const { result, rerender, unmount } = renderHook(
      (props: { dirty: boolean }) => usePracticeNavigation(props.dirty),
      { initialProps: { dirty: true } }
    );

    function clickLink(href: string) {
      anchor.href = href;
      const event = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        button: 0,
      });
      act(() => {
        anchor.dispatchEvent(event);
      });
      return event;
    }

    try {
      assert.equal(
        clickLink("http://localhost:3000/learn/practice?attempt=a#question-2")
          .defaultPrevented,
        false
      );
      assert.equal(
        clickLink("http://localhost:3000/learn/results").defaultPrevented,
        true
      );
      assert.ok(result.current.destination);
      assert.deepEqual(routes, []);
      act(() => result.current.stay());
      assert.equal(result.current.destination, null);
      clickLink("http://localhost:3000/learn/vocabulary");
      act(() => result.current.leave());
      assert.deepEqual(routes, ["/learn/vocabulary"]);
      rerender({ dirty: false });
      assert.equal(
        clickLink("http://localhost:3000/learn/results").defaultPrevented,
        false
      );
    } finally {
      unmount();
      anchor.remove();
      window.history.replaceState(null, "", prevHref);
    }
  });

  it("Back/Forward (popstate) khi chưa lưu xong sẽ giữ URL, mở xác nhận và chỉ rời khi chọn leave", () => {
    const learnState = { __NA: true, key: "learn" };
    const practiceState = { __NA: true, key: "practice-entry" };
    const win = createBrowserHistoryWindow([
      { href: "http://localhost/learn", state: learnState },
      {
        href: "http://localhost/learn/practice?attempt=a",
        state: practiceState,
      },
    ]);
    win.addEventListener("popstate", () => win.markRouterPopped());

    const spies = [
      vi
        .spyOn(window, "addEventListener")
        .mockImplementation(
          win.addEventListener.bind(win) as typeof window.addEventListener
        ),
      vi
        .spyOn(window, "removeEventListener")
        .mockImplementation(
          win.removeEventListener.bind(win) as typeof window.removeEventListener
        ),
      vi
        .spyOn(window, "history", "get")
        .mockReturnValue(win.history as unknown as History),
      vi
        .spyOn(window, "location", "get")
        .mockReturnValue(win.location as unknown as Location),
    ];

    const { result, rerender, unmount } = renderHook(
      (props: { dirty: boolean }) => usePracticeNavigation(props.dirty),
      { initialProps: { dirty: true } }
    );

    try {
      assert.deepEqual(win.pushed, []);
      act(() => win.history.back());
      assert.deepEqual(win.pushed, [
        { state: practiceState, title: "", url: "/learn/practice?attempt=a" },
      ]);
      assert.equal(
        win.location.href,
        "http://localhost/learn/practice?attempt=a"
      );
      assert.equal(win.routerPopped, 0);
      assert.ok(result.current.destination);

      act(() => result.current.stay());
      assert.equal(result.current.destination, null);
      assert.equal(win.backCalls, 1);
      assert.equal(win.routerPopped, 0);

      act(() => win.history.back());
      assert.equal(win.pushed.length, 2);
      assert.equal(win.routerPopped, 0);
      assert.ok(result.current.destination);

      act(() => result.current.leave());
      assert.equal(result.current.destination, null);
      assert.equal(win.backCalls, 3);
      assert.equal(win.routerPopped, 1);
      assert.equal(win.location.href, "http://localhost/learn");
      assert.deepEqual(routes, []);

      act(() => win.traverseTo(1));
      assert.equal(win.routerPopped, 2);
      act(() => win.history.back());
      assert.equal(win.pushed.length, 3);
      assert.equal(win.routerPopped, 2);

      act(() => result.current.stay());
      rerender({ dirty: false });
      act(() => win.history.back());
      assert.equal(win.pushed.length, 3);
      assert.equal(win.routerPopped, 3);
      assert.equal(win.location.href, "http://localhost/learn");
    } finally {
      unmount();
      spies.forEach((s) => s.mockRestore());
    }
  });

  it("popstate chỉ đổi hash cùng route đi qua bình thường và cross-route popstate sau nhảy neo giữ đúng URL sau neo", () => {
    const learnState = { __NA: true, key: "learn" };
    const practiceState = { __NA: true, key: "practice-entry" };
    const hash1State = { __NA: true, key: "hash-1" };
    const hash2State = { __NA: true, key: "hash-2" };
    const win = createBrowserHistoryWindow([
      { href: "http://localhost/learn", state: learnState },
      {
        href: "http://localhost/learn/practice?attempt=a",
        state: practiceState,
      },
    ]);
    win.addEventListener("popstate", () => win.markRouterPopped());

    const spies = [
      vi
        .spyOn(window, "addEventListener")
        .mockImplementation(
          win.addEventListener.bind(win) as typeof window.addEventListener
        ),
      vi
        .spyOn(window, "removeEventListener")
        .mockImplementation(
          win.removeEventListener.bind(win) as typeof window.removeEventListener
        ),
      vi
        .spyOn(window, "history", "get")
        .mockReturnValue(win.history as unknown as History),
      vi
        .spyOn(window, "location", "get")
        .mockReturnValue(win.location as unknown as Location),
    ];

    const { result, unmount } = renderHook(
      (props: { dirty: boolean }) => usePracticeNavigation(props.dirty),
      { initialProps: { dirty: true } }
    );

    try {
      act(() => win.jumpHash("#question-1", hash1State));
      act(() => win.jumpHash("#question-2", hash2State));
      assert.equal(result.current.destination, null);

      act(() => win.history.back());
      assert.equal(result.current.destination, null);
      assert.deepEqual(win.pushed, []);
      assert.equal(win.routerPopped, 1);
      assert.equal(
        win.location.href,
        "http://localhost/learn/practice?attempt=a#question-1"
      );

      act(() => win.traverseTo(0));
      assert.equal(win.routerPopped, 1);
      assert.ok(result.current.destination);
      assert.deepEqual(win.pushed, [
        {
          state: hash1State,
          title: "",
          url: "/learn/practice?attempt=a#question-1",
        },
      ]);

      act(() => result.current.stay());
      assert.equal(result.current.destination, null);

      act(() => win.jumpHash("#material-g-audio", null));
      act(() => win.traverseTo(0));
      assert.equal(win.pushed.length, 2);
      assert.deepEqual(win.pushed[1], {
        state: hash1State,
        title: "",
        url: "/learn/practice?attempt=a#material-g-audio",
      });

      act(() => result.current.leave());
      assert.equal(result.current.destination, null);
      assert.equal(win.routerPopped, 2);
      assert.equal(win.location.href, "http://localhost/learn");
    } finally {
      unmount();
      spies.forEach((s) => s.mockRestore());
    }
  });

  it("Navigation API (navigate traverse) cho phép đi qua hash cùng route, chặn rời route và traverseTo khi chọn leave", () => {
    const entries = [
      { href: "http://localhost/learn", key: "k-learn" },
      { href: "http://localhost/learn/practice?attempt=a", key: "k-practice" },
    ];
    let index = 1;
    const navListeners = new Set<(event: Event) => void>();
    const winListeners = new Map<string, Set<EventListener>>();
    const traverseCalls: string[] = [];

    function traverse(targetIndex: number) {
      const dest = entries[targetIndex];
      const event = Object.assign(new Event("navigate", { cancelable: true }), {
        navigationType: "traverse",
        destination: { url: dest.href, key: dest.key },
      });
      for (const fn of [...navListeners]) fn(event);
      if (!event.defaultPrevented) {
        index = targetIndex;
        locationMock.href = dest.href;
      }
      return event;
    }

    function pushHash(hash: string, key: string) {
      const url = new URL(locationMock.href);
      url.hash = hash;
      entries.splice(index + 1);
      entries.push({ href: url.href, key });
      index = entries.length - 1;
      locationMock.href = url.href;
      for (const fn of [...(winListeners.get("hashchange") ?? [])]) {
        fn(new Event("hashchange"));
      }
    }

    const locationMock = { href: entries[index].href };
    const navigationMock = {
      addEventListener(type: string, fn: (event: Event) => void) {
        if (type === "navigate") navListeners.add(fn);
      },
      removeEventListener(type: string, fn: (event: Event) => void) {
        if (type === "navigate") navListeners.delete(fn);
      },
      entries: () => entries,
      traverseTo(key: string) {
        traverseCalls.push(key);
        const targetIndex = entries.findIndex((e) => e.key === key);
        traverse(targetIndex);
        return { committed: Promise.resolve(), finished: Promise.resolve() };
      },
    };
    const originalNavDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "navigation"
    );
    Object.defineProperty(window, "navigation", {
      configurable: true,
      value: navigationMock,
    });
    const spies = [
      vi
        .spyOn(window, "location", "get")
        .mockReturnValue(locationMock as unknown as Location),
      vi
        .spyOn(window, "history", "get")
        .mockReturnValue({ state: { __NA: true } } as unknown as History),
      vi.spyOn(window, "addEventListener").mockImplementation(((
        type: string,
        fn: EventListener
      ) => {
        const set = winListeners.get(type) ?? new Set<EventListener>();
        set.add(fn);
        winListeners.set(type, set);
      }) as typeof window.addEventListener),
      vi.spyOn(window, "removeEventListener").mockImplementation(((
        type: string,
        fn: EventListener
      ) => {
        winListeners.get(type)?.delete(fn);
      }) as typeof window.removeEventListener),
    ];

    const { result, unmount } = renderHook(
      (props: { dirty: boolean }) => usePracticeNavigation(props.dirty),
      { initialProps: { dirty: true } }
    );

    try {
      pushHash("#question-1", "k-h1");
      pushHash("#question-2", "k-h2");
      let hashBack!: Event;
      act(() => {
        hashBack = traverse(2);
      });
      assert.equal(hashBack.defaultPrevented, false);
      assert.equal(result.current.destination, null);
      assert.equal(
        locationMock.href,
        "http://localhost/learn/practice?attempt=a#question-1"
      );

      let routeBack!: Event;
      act(() => {
        routeBack = traverse(0);
      });
      assert.equal(routeBack.defaultPrevented, true);
      assert.ok(result.current.destination);
      act(() => result.current.stay());
      assert.equal(result.current.destination, null);

      let routeBack2!: Event;
      act(() => {
        routeBack2 = traverse(0);
      });
      assert.equal(routeBack2.defaultPrevented, true);
      act(() => result.current.leave());
      assert.equal(result.current.destination, null);
      assert.deepEqual(traverseCalls, ["k-learn"]);
      assert.equal(locationMock.href, "http://localhost/learn");
    } finally {
      unmount();
      spies.forEach((s) => s.mockRestore());
      if (originalNavDescriptor) {
        Object.defineProperty(window, "navigation", originalNavDescriptor);
      } else {
        delete (window as unknown as Record<string, unknown>).navigation;
      }
    }
  });
});

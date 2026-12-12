import test from "node:test";
import assert from "node:assert/strict";
import { act, loadHook, mountHook } from "./helpers/load-hook.mjs";

test("liên kết nội bộ phải xác nhận trước khi bỏ đáp án chưa lưu; neo câu hỏi vẫn dùng được", async () => {
  const original = globalThis.window;
  const originalAnchor = globalThis.HTMLAnchorElement;
  globalThis.HTMLAnchorElement = class {};
  globalThis.window = Object.assign(new EventTarget(), {
    location: { href: "http://localhost/learn/practice?attempt=a" },
  });
  const routes = [];
  const usePracticeNavigation = loadHook(
    "src/features/practice/attempt/use-practice-navigation.ts",
    "usePracticeNavigation",
    { useRouter: () => ({ push: (url) => routes.push(url) }) }
  );
  const fixture = await mountHook(
    (props) => usePracticeNavigation(props.dirty),
    { dirty: true }
  );
  async function click(href) {
    const event = new Event("click", { cancelable: true });
    Object.defineProperties(event, {
      button: { value: 0 },
      target: {
        value: {
          closest: () =>
            Object.assign(new HTMLAnchorElement(), {
              href,
              target: "",
              hasAttribute: () => false,
            }),
        },
      },
    });
    await act(async () => window.dispatchEvent(event));
    return event;
  }
  try {
    assert.equal(
      (await click("http://localhost/learn/practice?attempt=a#question-2"))
        .defaultPrevented,
      false
    );
    assert.equal(
      (await click("http://localhost/learn/results")).defaultPrevented,
      true
    );
    assert.ok(fixture.current().destination);
    assert.deepEqual(routes, []);
    await act(async () => fixture.current().stay());
    assert.equal(fixture.current().destination, null);
    await click("http://localhost/learn/vocabulary");
    await act(async () => fixture.current().leave());
    assert.deepEqual(routes, ["/learn/vocabulary"]);
    await fixture.update({ dirty: false });
    assert.equal(
      (await click("http://localhost/learn/results")).defaultPrevented,
      false
    );
  } finally {
    await fixture.close();
    globalThis.window = original;
    globalThis.HTMLAnchorElement = originalAnchor;
  }
});

function createBrowserHistoryWindow(
  entries,
  initialIndex = entries.length - 1
) {
  let index = initialIndex;
  const listeners = new Map();
  const pushed = [];
  let backCalls = 0;
  let routerPopped = 0;

  const dispatch = (event) => {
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
      pushState(state, title, url) {
        const href = new URL(url, win.location.href).href;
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
    addEventListener(type, fn, options) {
      const capture =
        typeof options === "boolean" ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      list.push({ fn, capture });
      listeners.set(type, list);
    },
    removeEventListener(type, fn, options) {
      const capture =
        typeof options === "boolean" ? options : Boolean(options?.capture);
      const list = listeners.get(type) ?? [];
      listeners.set(
        type,
        list.filter((entry) => entry.fn !== fn || entry.capture !== capture)
      );
    },
    dispatchEvent: dispatch,
    jumpHash(hash, state = null) {
      const url = new URL(win.location.href);
      url.hash = hash;
      entries.splice(index + 1);
      entries.push({ href: url.href, state });
      index = entries.length - 1;
      win.location.href = url.href;
      dispatch(new Event("hashchange"));
    },
    traverseTo(targetIndex) {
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

test("Back/Forward (popstate) khi chưa lưu xong sẽ giữ URL, mở xác nhận và chỉ rời khi chọn leave", async () => {
  const original = globalThis.window;
  const originalAnchor = globalThis.HTMLAnchorElement;
  globalThis.HTMLAnchorElement = class {};
  const learnState = { __NA: true, key: "learn" };
  const practiceState = { __NA: true, key: "practice-entry" };
  const win = createBrowserHistoryWindow([
    { href: "http://localhost/learn", state: learnState },
    { href: "http://localhost/learn/practice?attempt=a", state: practiceState },
  ]);
  win.addEventListener("popstate", () => {
    win.markRouterPopped();
  });
  globalThis.window = win;
  const routes = [];
  const usePracticeNavigation = loadHook(
    "src/features/practice/attempt/use-practice-navigation.ts",
    "usePracticeNavigation",
    { useRouter: () => ({ push: (url) => routes.push(url) }) }
  );
  const fixture = await mountHook(
    (props) => usePracticeNavigation(props.dirty),
    { dirty: true }
  );
  try {
    assert.deepEqual(win.pushed, []);
    await act(async () => win.history.back());
    assert.deepEqual(win.pushed, [
      {
        state: practiceState,
        title: "",
        url: "/learn/practice?attempt=a",
      },
    ]);
    assert.equal(
      win.location.href,
      "http://localhost/learn/practice?attempt=a"
    );
    assert.equal(win.routerPopped, 0);
    assert.ok(fixture.current().destination);

    await act(async () => fixture.current().stay());
    assert.equal(fixture.current().destination, null);
    assert.equal(win.backCalls, 1);
    assert.equal(win.routerPopped, 0);

    await act(async () => win.history.back());
    assert.equal(win.pushed.length, 2);
    assert.equal(win.routerPopped, 0);
    assert.ok(fixture.current().destination);

    await act(async () => fixture.current().leave());
    assert.equal(fixture.current().destination, null);
    assert.equal(win.backCalls, 3);
    assert.equal(win.routerPopped, 1);
    assert.equal(win.pushed.length, 2);
    assert.equal(win.location.href, "http://localhost/learn");
    assert.deepEqual(routes, []);

    // Sau lượt leave, nếu quay lại route luyện tập khi vẫn dirty thì tiếp tục chặn cross-route popstate.
    await act(async () => win.traverseTo(1));
    assert.equal(win.routerPopped, 2);
    await act(async () => win.history.back());
    assert.equal(win.pushed.length, 3);
    assert.equal(win.routerPopped, 2);

    await act(async () => fixture.current().stay());
    await fixture.update({ dirty: false });
    await act(async () => win.history.back());
    assert.equal(win.pushed.length, 3);
    assert.equal(win.routerPopped, 3);
    assert.equal(win.location.href, "http://localhost/learn");
  } finally {
    await fixture.close();
    globalThis.window = original;
    globalThis.HTMLAnchorElement = originalAnchor;
  }
});

test("popstate chỉ đổi hash cùng route đi qua bình thường và cross-route popstate sau nhảy neo giữ đúng URL sau neo", async () => {
  const original = globalThis.window;
  const originalAnchor = globalThis.HTMLAnchorElement;
  globalThis.HTMLAnchorElement = class {};
  const learnState = { __NA: true, key: "learn" };
  const practiceState = { __NA: true, key: "practice-entry" };
  const hash1State = { __NA: true, key: "hash-1" };
  const hash2State = { __NA: true, key: "hash-2" };
  const win = createBrowserHistoryWindow([
    { href: "http://localhost/learn", state: learnState },
    { href: "http://localhost/learn/practice?attempt=a", state: practiceState },
  ]);
  win.addEventListener("popstate", () => {
    win.markRouterPopped();
  });
  globalThis.window = win;
  const usePracticeNavigation = loadHook(
    "src/features/practice/attempt/use-practice-navigation.ts",
    "usePracticeNavigation",
    { useRouter: () => ({ push() {} }) }
  );
  const fixture = await mountHook(
    (props) => usePracticeNavigation(props.dirty),
    { dirty: true }
  );
  try {
    await act(async () => win.jumpHash("#question-1", hash1State));
    await act(async () => win.jumpHash("#question-2", hash2State));
    assert.equal(fixture.current().destination, null);

    // (a) Back từ #question-2 về #question-1 cùng pathname+search không mở xác nhận và cập nhật savedUrl/savedState.
    await act(async () => win.history.back());
    assert.equal(fixture.current().destination, null);
    assert.deepEqual(win.pushed, []);
    assert.equal(win.routerPopped, 1);
    assert.equal(
      win.location.href,
      "http://localhost/learn/practice?attempt=a#question-1"
    );

    // (b) Back vượt ra khỏi route luyện tập về /learn sau khi đã cập nhật hash qua popstate.
    await act(async () => win.traverseTo(0));
    assert.equal(win.routerPopped, 1);
    assert.ok(fixture.current().destination);
    assert.deepEqual(win.pushed, [
      {
        state: hash1State,
        title: "",
        url: "/learn/practice?attempt=a#question-1",
      },
    ]);
    assert.equal(
      win.location.href,
      "http://localhost/learn/practice?attempt=a#question-1"
    );

    await act(async () => fixture.current().stay());
    assert.equal(fixture.current().destination, null);

    // Nhảy tiếp tới neo tài liệu (state null kiểu trình duyệt) vẫn giữ được state __NA gần nhất và cập nhật URL sau neo.
    await act(async () => win.jumpHash("#material-g-audio", null));
    await act(async () => win.traverseTo(0));
    assert.equal(win.pushed.length, 2);
    assert.deepEqual(win.pushed[1], {
      state: hash1State,
      title: "",
      url: "/learn/practice?attempt=a#material-g-audio",
    });
    assert.ok(fixture.current().destination);

    await act(async () => fixture.current().leave());
    assert.equal(fixture.current().destination, null);
    assert.equal(win.routerPopped, 2);
    assert.equal(win.location.href, "http://localhost/learn");
  } finally {
    await fixture.close();
    globalThis.window = original;
    globalThis.HTMLAnchorElement = originalAnchor;
  }
});

test("Navigation API (navigate traverse) cho phép đi qua hash cùng route, chặn rời route và traverseTo khi chọn leave", async () => {
  const original = globalThis.window;
  const originalAnchor = globalThis.HTMLAnchorElement;
  globalThis.HTMLAnchorElement = class {};
  const entries = [
    { href: "http://localhost/learn", key: "k-learn" },
    { href: "http://localhost/learn/practice?attempt=a", key: "k-practice" },
  ];
  let index = 1;
  const navListeners = new Set();
  const winListeners = new Map();
  const traverseCalls = [];
  const win = {
    location: { href: entries[index].href },
    history: { state: { __NA: true } },
    navigation: {
      addEventListener(type, fn) {
        if (type === "navigate") navListeners.add(fn);
      },
      removeEventListener(type, fn) {
        if (type === "navigate") navListeners.delete(fn);
      },
      entries() {
        return entries;
      },
      traverseTo(key) {
        traverseCalls.push(key);
        const targetIndex = entries.findIndex((e) => e.key === key);
        traverse(targetIndex);
        return {
          committed: Promise.resolve(),
          finished: Promise.resolve(),
        };
      },
    },
    addEventListener(type, fn) {
      const set = winListeners.get(type) ?? new Set();
      set.add(fn);
      winListeners.set(type, set);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
  };
  function traverse(targetIndex) {
    const dest = entries[targetIndex];
    const event = Object.assign(new Event("navigate", { cancelable: true }), {
      navigationType: "traverse",
      destination: { url: dest.href, key: dest.key },
    });
    for (const fn of [...navListeners]) fn(event);
    if (!event.defaultPrevented) {
      index = targetIndex;
      win.location.href = dest.href;
    }
    return event;
  }
  function pushHash(hash, key) {
    const url = new URL(win.location.href);
    url.hash = hash;
    entries.splice(index + 1);
    entries.push({ href: url.href, key });
    index = entries.length - 1;
    win.location.href = url.href;
    for (const fn of [...(winListeners.get("hashchange") ?? [])]) {
      fn(new Event("hashchange"));
    }
  }
  globalThis.window = win;
  const usePracticeNavigation = loadHook(
    "src/features/practice/attempt/use-practice-navigation.ts",
    "usePracticeNavigation",
    { useRouter: () => ({ push() {} }) }
  );
  const fixture = await mountHook(
    (props) => usePracticeNavigation(props.dirty),
    { dirty: true }
  );
  try {
    pushHash("#question-1", "k-h1");
    pushHash("#question-2", "k-h2");
    // Hash-only traverse passes through without opening confirmation.
    let hashBack;
    await act(async () => {
      hashBack = traverse(2);
    });
    assert.equal(hashBack.defaultPrevented, false);
    assert.equal(fixture.current().destination, null);
    assert.equal(
      win.location.href,
      "http://localhost/learn/practice?attempt=a#question-1"
    );

    // Cross-route traverse is cancelled and opens confirmation.
    let routeBack;
    await act(async () => {
      routeBack = traverse(0);
    });
    assert.equal(routeBack.defaultPrevented, true);
    assert.ok(fixture.current().destination);
    assert.equal(
      win.location.href,
      "http://localhost/learn/practice?attempt=a#question-1"
    );

    await act(async () => fixture.current().stay());
    assert.equal(fixture.current().destination, null);

    // Second cross-route traverse followed by leave() uses traverseTo(key) and completes traversal.
    let routeBack2;
    await act(async () => {
      routeBack2 = traverse(0);
    });
    assert.equal(routeBack2.defaultPrevented, true);
    await act(async () => fixture.current().leave());
    assert.equal(fixture.current().destination, null);
    assert.deepEqual(traverseCalls, ["k-learn"]);
    assert.equal(win.location.href, "http://localhost/learn");
  } finally {
    await fixture.close();
    globalThis.window = original;
    globalThis.HTMLAnchorElement = originalAnchor;
  }
});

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
    "src/features/practice/hooks/use-practice-navigation.ts",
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

function createBrowserLikeWindow(href, history) {
  const listeners = new Map();
  return {
    location: { href },
    history,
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
    dispatchEvent(event) {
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
    },
  };
}

test("Back/Forward (popstate) khi chưa lưu xong sẽ giữ URL, mở xác nhận và chỉ rời khi chọn leave", async () => {
  const original = globalThis.window;
  const originalAnchor = globalThis.HTMLAnchorElement;
  globalThis.HTMLAnchorElement = class {};
  const historyState = { __NA: true, key: "practice-entry" };
  const pushed = [];
  let backCalls = 0;
  let routerPopped = 0;
  const win = createBrowserLikeWindow(
    "http://localhost/learn/practice?attempt=a",
    {
      state: historyState,
      pushState(state, title, url) {
        pushed.push({ state, title, url });
      },
      back() {
        backCalls++;
        win.dispatchEvent(new Event("popstate"));
      },
    }
  );
  win.addEventListener("popstate", () => {
    routerPopped++;
  });
  globalThis.window = win;
  const routes = [];
  const usePracticeNavigation = loadHook(
    "src/features/practice/hooks/use-practice-navigation.ts",
    "usePracticeNavigation",
    { useRouter: () => ({ push: (url) => routes.push(url) }) }
  );
  const fixture = await mountHook(
    (props) => usePracticeNavigation(props.dirty),
    { dirty: true }
  );
  try {
    assert.deepEqual(pushed, []);
    await act(async () => win.dispatchEvent(new Event("popstate")));
    assert.deepEqual(pushed, [
      {
        state: historyState,
        title: "",
        url: "/learn/practice?attempt=a",
      },
    ]);
    assert.equal(routerPopped, 0);
    assert.ok(fixture.current().destination);

    await act(async () => fixture.current().stay());
    assert.equal(fixture.current().destination, null);
    assert.equal(backCalls, 0);
    assert.equal(routerPopped, 0);

    await act(async () => win.dispatchEvent(new Event("popstate")));
    assert.equal(pushed.length, 2);
    assert.equal(routerPopped, 0);
    assert.ok(fixture.current().destination);

    await act(async () => fixture.current().leave());
    assert.equal(fixture.current().destination, null);
    assert.equal(backCalls, 1);
    assert.equal(routerPopped, 1);
    assert.equal(pushed.length, 2);
    assert.deepEqual(routes, []);

    // Sau lượt leave, cờ bypass phải được đặt lại nếu phiên vẫn đang dirty.
    await act(async () => win.dispatchEvent(new Event("popstate")));
    assert.equal(pushed.length, 3);
    assert.equal(routerPopped, 1);

    await fixture.update({ dirty: false });
    await act(async () => win.dispatchEvent(new Event("popstate")));
    assert.equal(pushed.length, 3);
    assert.equal(routerPopped, 2);
  } finally {
    await fixture.close();
    globalThis.window = original;
    globalThis.HTMLAnchorElement = originalAnchor;
  }
});

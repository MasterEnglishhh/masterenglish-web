import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { act, loadHook, mountHook } from "./helpers/load-hook.mjs";

const read = (relPath) =>
  readFileSync(new URL(`../${relPath}`, import.meta.url), "utf8");

test(".slide-indicator chỉ transition transform và opacity (không transition width/height)", () => {
  const uiCss = read("src/styles/ui.css");
  const match = uiCss.match(
    /\[data-slide-ready="true"\]\s*>\s*\.slide-indicator\s*\{([^}]*)\}/
  );
  assert.ok(
    match,
    "Phải có quy tắc [data-slide-ready='true'] > .slide-indicator"
  );
  const body = match[1];
  const transition = body.match(/transition\s*:([^;]+)/);
  assert.ok(transition, "Phải khai báo transition cho .slide-indicator");
  assert.match(transition[1], /\btransform\b/);
  assert.match(transition[1], /\bopacity\b/);
  assert.doesNotMatch(transition[1], /\bwidth\b|\bheight\b/);
});

test("chỉ bật scroll-behavior: smooth trên html:has(.lp-root) và tắt khi prefers-reduced-motion", () => {
  const baseCss = read("src/styles/base.css");
  const uiCss = read("src/styles/ui.css");

  assert.doesNotMatch(
    baseCss,
    /(^|\n)\s*html\s*\{[^}]*scroll-behavior\s*:\s*smooth/,
    "html toàn app không được đặt scroll-behavior: smooth"
  );
  assert.match(
    baseCss,
    /html:has\(\.lp-root\)\s*\{[^}]*scroll-behavior\s*:\s*smooth/,
    "base.css phải bật scroll-behavior: smooth cho html:has(.lp-root)"
  );
  assert.match(
    uiCss,
    /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{[\s\S]*html,\s*html:has\(\.lp-root\)\s*\{[^}]*scroll-behavior\s*:\s*auto/,
    "ui.css phải tắt scroll-behavior cho cả html và html:has(.lp-root) khi prefers-reduced-motion: reduce"
  );
});

test("practice.css dùng token màu --success/--danger và vùng chạm .practice-references a >= 44px", () => {
  const practiceCss = read("src/features/practice/styles/practice.css");

  assert.doesNotMatch(practiceCss, /#237649|#a23736/i);
  assert.match(practiceCss, /var\(--success\)/);
  assert.match(practiceCss, /var\(--danger\)/);

  const refLinkMatch = practiceCss.match(
    /\.practice-references\s+a\s*\{([^}]*)\}/
  );
  assert.ok(refLinkMatch, "Phải có quy tắc .practice-references a");
  assert.match(refLinkMatch[1], /min-height\s*:\s*44px/);
});

test("questions.tsx bỏ glass-card và practice.css tối ưu content-visibility với nền đặc", () => {
  const questionsTsx = read("src/features/practice/components/questions.tsx");
  const practiceCss = read("src/features/practice/styles/practice.css");

  assert.doesNotMatch(
    questionsTsx,
    /\bglass-card\b/,
    "questions.tsx không được gắn glass-card lên .practice-question hoặc .practice-group-material"
  );

  const sharedCardMatch = practiceCss.match(
    /\.practice-question,\s*\.practice-group-material\s*\{([^}]*)\}/
  );
  assert.ok(
    sharedCardMatch,
    "Phải có quy tắc .practice-question, .practice-group-material"
  );
  assert.match(sharedCardMatch[1], /background\s*:\s*var\(--glass-bg-solid\)/);
  assert.doesNotMatch(sharedCardMatch[1], /backdrop-filter/);

  const questionMatch = practiceCss.match(
    /(?:^|\n)\s*\.practice-question\s*\{([^}]*)\}/
  );
  assert.ok(questionMatch, "Phải có quy tắc riêng cho .practice-question");
  assert.match(questionMatch[1], /content-visibility\s*:\s*auto/);
  assert.match(questionMatch[1], /contain-intrinsic-size\s*:\s*auto\s+320px/);
});

test(".lp-splash và .lp-cursor khớp token z-index và --z-splash > --z-cursor", () => {
  const tokensCss = read("src/styles/tokens.css");
  const marketingCss = read("src/features/marketing/styles/marketing.css");

  const splashMatch = marketingCss.match(/\.lp-splash\s*\{([^}]*)\}/);
  assert.ok(splashMatch, "Phải có quy tắc .lp-splash");
  assert.match(splashMatch[1], /z-index\s*:\s*var\(--z-splash\)/);

  const cursorMatch = marketingCss.match(
    /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*\{[\s\S]*?\.lp-cursor\s*\{([^}]*)\}/
  );
  assert.ok(cursorMatch, "Phải có quy tắc .lp-cursor trong media query");
  assert.match(cursorMatch[1], /z-index\s*:\s*var\(--z-cursor\)/);

  const zSplash = tokensCss.match(/--z-splash\s*:\s*(\d+)/);
  const zCursor = tokensCss.match(/--z-cursor\s*:\s*(\d+)/);
  assert.ok(
    zSplash && zCursor,
    "tokens.css phải khai báo --z-splash và --z-cursor"
  );
  assert.ok(
    Number(zSplash[1]) > Number(zCursor[1]),
    `--z-splash (${zSplash[1]}) phải lớn hơn --z-cursor (${zCursor[1]})`
  );
});

test("useSlidingIndicator bọc scrollIntoView trong requestAnimationFrame và hủy khi unmount", async () => {
  const originalWindow = globalThis.window;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;

  const scrollCalls = [];
  const rafQueue = new Map();
  const cancelledIds = [];
  let nextId = 1;

  globalThis.window = {
    matchMedia: () => ({ matches: false }),
  };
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

  const useSlidingIndicator = loadHook(
    "src/hooks/use-sliding-indicator.ts",
    "useSlidingIndicator"
  );

  const fixture = await mountHook(
    (props) =>
      useSlidingIndicator(
        { current: container },
        { current: indicator },
        props.activeKey,
        { scrollIntoView: true }
      ),
    { activeKey: "tab-1" }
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

    await fixture.update({ activeKey: "tab-2" });
    assert.equal(rafQueue.size, 1, "Đổi activeKey phải xếp lịch rAF mới");
    const [pendingId] = [...rafQueue.keys()];

    await fixture.close();
    assert.ok(
      cancelledIds.includes(pendingId),
      "Unmount trước khi rAF chạy phải gọi cancelAnimationFrame"
    );
  } finally {
    globalThis.window = originalWindow;
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancel;
  }
});

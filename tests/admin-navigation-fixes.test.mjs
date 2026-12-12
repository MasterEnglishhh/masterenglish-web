import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import React from "react";
import { act, create } from "react-test-renderer";
import ts from "typescript";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const require = createRequire(import.meta.url);

function loadModule(file, mocks = {}) {
  const cache = new Map();
  function load(filename) {
    const absolute = path.resolve(filename);
    if (cache.has(absolute)) return cache.get(absolute).exports;
    const mod = { exports: {} };
    cache.set(absolute, mod);
    const compiled = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;

    const localRequire = (specifier) => {
      if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
      if (specifier.endsWith(".css")) return {};
      if (specifier === "next/link") {
        return {
          __esModule: true,
          default: ({ children, ...props }) =>
            React.createElement("a", props, children),
        };
      }
      if (!specifier.startsWith(".") && !specifier.startsWith("@/")) {
        return require(specifier);
      }
      const target = specifier.startsWith("@/")
        ? path.resolve("src", specifier.slice(2))
        : path.resolve(path.dirname(absolute), specifier);
      const resolved = [
        target,
        `${target}.ts`,
        `${target}.tsx`,
        path.join(target, "index.ts"),
        path.join(target, "index.tsx"),
      ].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      assert.ok(resolved, `Missing module: ${target}`);
      return load(resolved);
    };

    new Function("require", "module", "exports", compiled)(
      localRequire,
      mod,
      mod.exports
    );
    return mod.exports;
  }

  return load(file);
}

async function render(t, element) {
  let renderer;
  await act(async () => {
    renderer = create(element);
  });
  t.after(() => act(async () => renderer.unmount()));
  return renderer;
}

const collectText = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  return collectText(node.children);
};

const textOf = (renderer) => collectText(renderer.toJSON());

test("getAdminSectionLabel returns expected labels including /admin/notifications", () => {
  const nav = loadModule("src/features/admin/data/navigation.ts");
  assert.equal(typeof nav.getAdminSectionLabel, "function");
  assert.equal(
    nav.getAdminSectionLabel("/admin/notifications"),
    "THÔNG BÁO & NHẮC HỌC"
  );
  assert.equal(nav.getAdminSectionLabel("/admin"), "TỔNG QUAN");
  assert.equal(
    nav.getAdminSectionLabel("/admin/users"),
    "TÀI KHOẢN & PHÂN QUYỀN"
  );
  assert.equal(
    nav.getAdminSectionLabel("/admin/content"),
    "QUẢN TRỊ NỘI DUNG"
  );
  assert.equal(
    nav.getAdminSectionLabel("/admin/system"),
    "CHÍNH SÁCH & NHẬT KÝ"
  );
  assert.equal(
    nav.getAdminSectionLabel("/admin/account"),
    "TÀI KHOẢN CÁ NHÂN"
  );
});

test("isAdminRouteActive matches sub-routes accurately without matching /admin prefix", () => {
  const nav = loadModule("src/features/admin/data/navigation.ts");
  assert.equal(typeof nav.isAdminRouteActive, "function");
  assert.equal(
    nav.isAdminRouteActive("/admin/content/revisions", "/admin/content"),
    true
  );
  assert.equal(nav.isAdminRouteActive("/admin", "/admin"), true);
  assert.equal(nav.isAdminRouteActive("/admin/content", "/admin"), false);
  assert.equal(
    nav.isAdminRouteActive("/admin/content-extra", "/admin/content"),
    false
  );
});

test("AdminTopbar, AdminSidebar, AdminMobileNav, and AdminContentTransition share active route and label helpers", async (t) => {
  const commonMocks = {
    "next/navigation": {
      usePathname: () => "/admin/notifications",
    },
    "@/features/auth": {
      useAuthSession: () => ({
        user: { roles: ["SYSTEM_ADMIN"] },
      }),
      AccountActions: () => React.createElement("div", null, "AccountActions"),
    },
    "@/components/brand": {
      Brand: () => React.createElement("span", null, "Brand"),
    },
    "@/lib/use-sliding-indicator": {
      useSlidingIndicator: () => {},
    },
  };

  const { AdminTopbar } = loadModule(
    "src/features/admin/components/admin-topbar.tsx",
    commonMocks
  );
  const topbar = await render(t, React.createElement(AdminTopbar));
  assert.match(textOf(topbar), /THÔNG BÁO & NHẮC HỌC/);

  const subrouteMocks = {
    ...commonMocks,
    "next/navigation": {
      usePathname: () => "/admin/content/revisions",
    },
    "@/components/mascot": {
      Mascot: () => React.createElement("span", null, "Mascot"),
    },
    "@/components/route-transition": {
      RouteTransition: ({ order, children }) =>
        React.createElement("div", { "data-order": order }, children),
    },
  };

  const { AdminMobileNav } = loadModule(
    "src/features/admin/components/admin-mobile-nav.tsx",
    subrouteMocks
  );
  const mobileNav = await render(t, React.createElement(AdminMobileNav));
  const activeMobileLinks = mobileNav.root.findAll(
    (node) => node.type === "a" && node.props["aria-current"] === "page"
  );
  assert.equal(activeMobileLinks.length, 1);
  assert.equal(activeMobileLinks[0].props.href, "/admin/content");

  const { AdminSidebar } = loadModule(
    "src/features/admin/components/admin-sidebar.tsx",
    subrouteMocks
  );
  const sidebar = await render(t, React.createElement(AdminSidebar));
  const activeSideLinks = sidebar.root.findAll(
    (node) => node.type === "a" && node.props["aria-current"] === "page"
  );
  assert.equal(activeSideLinks.length, 1);
  assert.equal(activeSideLinks[0].props.href, "/admin/content");

  const { AdminContentTransition } = loadModule(
    "src/features/admin/components/admin-content-transition.tsx",
    subrouteMocks
  );
  const transition = await render(
    t,
    React.createElement(AdminContentTransition, null, "Child")
  );
  assert.equal(
    transition.root.findByProps({ "data-order": 2 }).props["data-order"],
    2
  );
});

test("Admin areas tách riêng Quản trị nội dung và Quản trị người dùng cùng nút chuyển khu theo vai trò", async (t) => {
  const nav = loadModule("src/features/admin/data/navigation.ts");
  assert.equal(nav.getAdminArea("/admin/content"), "content");
  assert.equal(nav.getAdminArea("/admin/import"), "content");
  assert.equal(nav.getAdminArea("/admin/media"), "content");
  assert.equal(nav.getAdminArea("/admin/users"), "users");
  assert.equal(nav.getAdminArea("/admin/system"), "users");
  assert.equal(nav.getAdminArea("/admin/notifications"), "users");
  assert.equal(nav.getAdminArea("/admin"), "overview");

  const contentHrefs = nav.getAdminAreaNavItems("/admin/content", false, true).map((i) => i.href);
  assert.deepEqual(contentHrefs, ["/admin/content", "/admin/import", "/admin/media", "/admin/voice-reviews"]);

  const usersHrefs = nav.getAdminAreaNavItems("/admin/users", true, false).map((i) => i.href);
  assert.deepEqual(usersHrefs, ["/admin/users", "/admin/system", "/admin/notifications"]);

  assert.equal(nav.getAdminAreaSwitch("/admin/content", false, true), null);
  assert.equal(nav.getAdminAreaSwitch("/admin/content", true, true)?.href, "/admin/users");
  assert.equal(nav.getAdminAreaSwitch("/admin/users", true, true)?.href, "/admin/content");
  assert.equal(nav.getAdminAreaSwitch("/admin/content", true, false)?.href, "/admin/users");

  const makeMocks = (pathname, roles) => ({
    "next/navigation": { usePathname: () => pathname },
    "@/features/auth": {
      useAuthSession: () => ({ user: { roles } }),
      AccountActions: () => React.createElement("div", null, "AccountActions"),
    },
    "@/components/brand": { Brand: () => React.createElement("span", null, "Brand") },
    "@/components/mascot": { Mascot: () => React.createElement("span", null, "Mascot") },
    "@/lib/use-sliding-indicator": { useSlidingIndicator: () => {} },
  });

  const { AdminTopbar } = loadModule("src/features/admin/components/admin-topbar.tsx", makeMocks("/admin/notifications", ["SYSTEM_ADMIN"]));
  const topbar = await render(t, React.createElement(AdminTopbar));
  const areaBreadcrumb = topbar.root.find((node) => node.type === "a" && node.props.href === "/admin/users");
  assert.match(collectText(areaBreadcrumb.children), /QUẢN TRỊ NGƯỜI DÙNG/);

  const { AdminSidebar: ContentOnlySidebar } = loadModule(
    "src/features/admin/components/admin-sidebar.tsx",
    makeMocks("/admin/content", ["CONTENT_ADMIN"])
  );
  const contentOnly = await render(t, React.createElement(ContentOnlySidebar));
  const contentLinks = contentOnly.root.findAll((node) => node.type === "a").map((node) => node.props.href);
  assert.equal(contentLinks.includes("/admin/users"), false);
  assert.equal(contentLinks.includes("/admin/system"), false);
  assert.equal(contentLinks.includes("/admin/import"), true);

  const { AdminSidebar: DualSidebar } = loadModule(
    "src/features/admin/components/admin-sidebar.tsx",
    makeMocks("/admin/content", ["CONTENT_ADMIN", "SYSTEM_ADMIN"])
  );
  const dual = await render(t, React.createElement(DualSidebar));
  const switchLink = dual.root.find((node) => node.type === "a" && node.props.href === "/admin/users");
  assert.match(collectText(switchLink.children), /Quản trị người dùng/);
});

test("PracticePage blocks invalid ?attempt UUID before fetchAttempt and provides link back to /learn/results", async (t) => {
  let fetched = 0;
  const { PracticePage } = loadModule(
    "src/features/practice/components/practice-page.tsx",
    {
      "next/navigation": {
        useSearchParams: () => new URLSearchParams("attempt=not-a-uuid"),
      },
      "../lib/practice-client": {
        fetchAttempt: () => {
          fetched++;
          return Promise.resolve({ ok: true, data: {} });
        },
      },
      "../hooks/use-attempt-session": {
        useAttemptSession: () => ({}),
      },
      "../hooks/use-practice-navigation": {
        usePracticeNavigation: () => ({}),
      },
      "./questions": {
        Questions: () => null,
      },
    }
  );

  const renderer = await render(t, React.createElement(PracticePage));
  assert.equal(fetched, 0);
  const alert = renderer.root.findByProps({ role: "alert" });
  assert.ok(alert);
  assert.match(textOf(renderer), /Mã bài luyện không hợp lệ/);
  const backLink = renderer.root.find(
    (node) => node.type === "a" && node.props.href === "/learn/results"
  );
  assert.ok(backLink);
});

test("AiTutorPreview uses updated TOEIC practice copy and CTA", async (t) => {
  const { AiTutorPreview } = loadModule(
    "src/features/learning/components/ai-tutor-preview.tsx"
  );
  const renderer = await render(t, React.createElement(AiTutorPreview));
  const output = textOf(renderer);
  assert.match(output, /Mở khu luyện TOEIC/);
  assert.match(output, /luyện các bộ đề TOEIC theo từng Part/);
  assert.doesNotMatch(output, /Xem bài TOEIC mẫu/);
});

test("GrammarStatistics renders distinct topic short IDs instead of identical static text", async (t) => {
  const { ResultsPage } = loadModule(
    "src/features/results/components/results-page.tsx",
    {
      "next/navigation": {
        useSearchParams: () => new URLSearchParams("category=GRAMMAR"),
        useRouter: () => ({ push: () => {} }),
      },
      "@/features/vocabulary": {
        ProgressView: () => null,
      },
      "@/features/practice": {
        AttemptReview: () => null,
        fetchHistory: async () => ({
          ok: true,
          data: {
            items: [],
            page: 0,
            size: 10,
            totalItems: 0,
            totalPages: 0,
            hasNext: false,
          },
        }),
        fetchResults: async () => ({ ok: true, data: {} }),
        fetchTopicStatistics: async () => ({
          ok: true,
          data: [
            {
              topicId: "12345678-aaaa-4bbb-8ccc-000000000001",
              attemptCount: 2,
              questionCount: 10,
              correctCount: 8,
              accuracyPercent: 80,
              view: "allocation",
            },
            {
              topicId: "abcdef12-aaaa-4bbb-8ccc-000000000002",
              attemptCount: 1,
              questionCount: 5,
              correctCount: 4,
              accuracyPercent: 80,
              view: "allocation",
            },
          ],
        }),
      },
    }
  );

  const renderer = await render(t, React.createElement(ResultsPage));
  const output = textOf(renderer);
  assert.match(output, /Chủ điểm · 12345678/);
  assert.match(output, /Chủ điểm · abcdef12/);
  assert.doesNotMatch(output, /Xem chủ điểm/);
});

test("admin navigation exposes /admin/voice-reviews only to CONTENT_ADMIN", () => {
  const nav = loadModule("src/features/admin/data/navigation.ts");
  assert.equal(nav.getAdminSectionLabel("/admin/voice-reviews"), "CHẤM PHÁT ÂM");
  assert.equal(nav.getAdminArea("/admin/voice-reviews"), "content");

  const contentItems = nav.getAdminAreaNavItems("/admin/voice-reviews", false, true);
  assert.ok(contentItems.some((item) => item.href === "/admin/voice-reviews"));

  const systemOnlyItems = nav.getAdminNavItems(true, false);
  assert.ok(!systemOnlyItems.some((item) => item.href === "/admin/voice-reviews"));
});

import type { BrowserContext, Page, Route } from "@playwright/test";

/**
 * Chạy với backend thật: `E2E_REAL_BACKEND=1 E2E_PASSWORD=... E2E_LEARNER_EMAIL=... E2E_ADMIN_EMAIL=...`.
 * Khi bật, mọi `mockRoute` bị bỏ qua và `mockSession` đăng nhập thật qua giao diện.
 */
export const realBackend = process.env.E2E_REAL_BACKEND === "1";

export const viewports = [
  { width: 1440, height: 900 },
  { width: 850, height: 1024 },
  { width: 600, height: 900 },
  { width: 360, height: 800 },
];

export const learner = {
  id: "u1",
  email: "hoc.vien@example.com",
  displayName: "Nguyễn An",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["LEARNER"],
  phone: null,
  avatarMediaId: null,
};
export const admin = { ...learner, roles: ["SYSTEM_ADMIN"] };

type RouteHandler = (route: Route) => unknown;

/** Chặn API bằng dữ liệu giả; ở chế độ backend thật thì không làm gì để request đi tới máy chủ thật. */
export function mockRoute(target: Page | BrowserContext, url: string, handler: RouteHandler) {
  if (realBackend) return Promise.resolve();
  return target.route(url, handler as Parameters<Page["route"]>[1]);
}

async function loginThroughForm(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(process.env.E2E_PASSWORD ?? "");
  await page.getByRole("button", { name: /^Đăng nhập/ }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 20000 });
}

/** Dựng phiên: giả (`/me` trả người dùng) hoặc, ở chế độ backend thật, đăng nhập bằng tài khoản thật. */
export async function mockSession(page: Page, user: typeof learner | null) {
  await page.addInitScript(() => localStorage.setItem("me_intro_seen", "1"));
  if (realBackend) {
    if (user) {
      const email = user.roles.includes("SYSTEM_ADMIN") ? process.env.E2E_ADMIN_EMAIL : process.env.E2E_LEARNER_EMAIL;
      if (!email) throw new Error("Thiếu E2E_LEARNER_EMAIL / E2E_ADMIN_EMAIL cho chế độ backend thật.");
      await loginThroughForm(page, email);
    }
    return;
  }
  await mockRoute(page, "**/api/v1/users/me", (route) =>
    user ? route.fulfill({ json: user }) : route.fulfill({ status: 401, json: {} })
  );
  await mockRoute(page, "**/api/v1/auth/refresh", (route) => route.fulfill({ status: 401, json: {} }));
  await mockRoute(page, "**/api/v1/users/me/goal", (route) =>
    route.fulfill({ json: { targetScore: 750, dailyMinutes: 45, targetDate: null } })
  );
  await mockRoute(page, "**/api/v1/admin/overview/**", (route) => route.fulfill({ json: [] }));
}

export async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

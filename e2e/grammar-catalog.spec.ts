import { expect, test } from "@playwright/test";
import {
  learner,
  mockRoute,
  mockSession,
  overflow,
  realBackend,
} from "./helpers";

const topics = Array.from({ length: 8 }, (_, index) => ({
  id: `12345678-1234-4234-8234-${String(index + 1).padStart(12, "0")}`,
  slug: `chu-diem-${index + 1}`,
  name: `Chủ điểm ${index + 1}`,
  description: "Đọc bài học và làm bài luyện tập cho chủ điểm này.",
  difficulty: "BASIC",
  sortOrder: index,
}));

test.skip(realBackend, "Kiểm thử bố cục với danh mục giả lập.");

for (const width of [360, 1440]) {
  test(`bộ lọc và luyện trộn dùng được ở màn rộng ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 720 });
    await mockSession(page, learner);
    await mockRoute(page, "**/api/v1/grammar/progress/topics", (route) =>
      route.fulfill({ json: [] })
    );
    await mockRoute(page, "**/api/v1/grammar/topics?**", (route) =>
      route.fulfill({
        json: {
          items: topics,
          page: 0,
          size: 12,
          totalItems: 8,
          totalPages: 1,
          hasNext: false,
        },
      })
    );
    await page.goto("/learn/grammar");
    const filter = page.getByRole("searchbox", { name: "Tìm chủ điểm" });
    await expect(filter).toBeVisible();
    await filter.focus();
    await expect(filter).toBeFocused();
    expect(await overflow(page)).toBe(0);

    const topbar = page.locator(".learning-topbar").last();
    await page.evaluate(() => window.scrollTo(0, 380));
    await expect
      .poll(async () => (await topbar.boundingBox())?.y ?? 0)
      .toBeLessThan(0);

    const mix = page.getByRole("button", { name: "Luyện trộn" });
    await expect(mix).toBeDisabled();
    await page
      .getByRole("checkbox", { name: "Chọn Chủ điểm 1 để luyện trộn" })
      .check();
    await page
      .getByRole("checkbox", { name: "Chọn Chủ điểm 2 để luyện trộn" })
      .check();
    await expect(page.getByText("Đã chọn: 2.")).toBeVisible();
    await expect(mix).toBeEnabled();
  });
}

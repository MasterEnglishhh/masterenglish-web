import { expect, test } from "@playwright/test";
import { dashboard, learner, mockSession, overflow } from "./helpers";

for (const width of [360, 1440]) {
  test(`lưu mục tiêu cập nhật lại dashboard ở ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await mockSession(page, learner);
    let reads = 0;
    let score = 750;
    await page.route("**/api/v1/dashboard", (route) =>
      route.fulfill({
        json: {
          ...dashboard,
          studyPlan: {
            ...dashboard.studyPlan,
            toeicTarget: {
              ...dashboard.studyPlan.toeicTarget,
              targetScore: score,
            },
          },
        },
      })
    );
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/api/v1/dashboard") reads++;
    });
    await page.route("**/api/v1/auth/csrf", (route) =>
      route.fulfill({ json: { headerName: "X-XSRF-TOKEN", token: "test" } })
    );
    await page.route("**/api/v1/users/me/goal", (route) => {
      if (route.request().method() === "PUT")
        score = route.request().postDataJSON().targetScore;
      return route.fulfill({
        json: { targetScore: score, dailyMinutes: 45, targetDate: null },
      });
    });
    await page.goto("/learn");
    await expect(page.locator(".goal-score strong")).toContainText("750");
    await expect.poll(() => reads).toBe(1);
    await page
      .getByRole("button", { name: "Chỉnh sửa mục tiêu học tập", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Điểm TOEIC mục tiêu:").fill("800");
    await dialog
      .getByRole("button", { name: "Lưu mục tiêu", exact: true })
      .click();
    await expect(dialog).toBeHidden();
    await expect(page.locator(".goal-score strong")).toContainText("800");
    await expect.poll(() => reads).toBe(2);
    await expect(
      page
        .locator(".study-card")
        .filter({
          has: page.getByRole("heading", {
            name: "Điểm TOEIC hướng tới",
            exact: true,
          }),
        })
        .locator(".study-number")
    ).toHaveText("800");
    await expect.poll(() => overflow(page)).toBeLessThanOrEqual(1);
  });
}

for (const role of ["LEARNER", "CONTENT_ADMIN", "SYSTEM_ADMIN"]) {
  test(`CTA trang chủ đúng khu vực của ${role}`, async ({ page }) => {
    await mockSession(page, { ...learner, roles: [role] });
    await page.goto("/");
    const isLearner = role === "LEARNER";
    await expect(
      page
        .getByRole("link", {
          name: isLearner ? "Vào không gian học" : "Vào khu quản trị",
          exact: true,
        })
        .first()
    ).toHaveAttribute("href", isLearner ? "/learn" : "/admin");
  });
}

test("bấm Back khi đáp án chưa lưu xong sẽ chặn, giữ trang khi ở lại và quay về khi xác nhận rời", async ({
  page,
}) => {
  const attemptId = "11111111-1111-4111-8111-111111111111";
  const setId = "22222222-2222-4222-8222-222222222222";
  const snapshotId = "33333333-3333-4333-8333-333333333333";
  const optionA = "44444444-4444-4444-8444-444444444441";
  const optionB = "44444444-4444-4444-8444-444444444442";
  await mockSession(page, learner);
  await page.route("**/api/v1/auth/csrf", (route) =>
    route.fulfill({ json: { headerName: "X-XSRF-TOKEN", token: "test" } })
  );
  await page.route("**/api/v1/study-sessions**", (route) =>
    route.fulfill({
      json: {
        sessionId: "55555555-5555-4555-8555-555555555555",
        creditToken: "66666666-6666-4666-8666-666666666666",
        version: 0,
        todayActiveMinutes: 10,
        closedAt: null,
        rolledOver: false,
      },
    })
  );
  await page.route("**/api/v1/attempts**", (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/v1/attempts") {
      return route.fulfill({
        json: {
          items: [
            {
              id: attemptId,
              category: "TOEIC",
              sourceType: "PRACTICE_SET",
              sourceSetId: setId,
              topicIds: [],
              status: "IN_PROGRESS",
              totalCount: 1,
              correctCount: null,
              score: null,
              startedAt: "2026-11-29T10:00:00Z",
              submittedAt: null,
            },
          ],
          page: 0,
          size: 12,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
        },
      });
    }
    if (pathname === `/api/v1/attempts/${attemptId}`) {
      return route.fulfill({
        json: {
          id: attemptId,
          category: "TOEIC",
          attemptMode: "PRACTICE",
          status: "IN_PROGRESS",
          source: {
            type: "PRACTICE_SET",
            practiceSetId: setId,
            topicIds: [],
          },
          totalCount: 1,
          startedAt: "2026-11-29T10:00:00Z",
          lastActiveAt: "2026-11-29T10:00:00Z",
          deadlineAt: null,
          groups: [],
          questions: [
            {
              snapshotId,
              ordinal: 1,
              displayNumber: 1,
              groupSnapshotId: null,
              partNumber: 5,
              questionKind: "STANDARD",
              optionDisplay: "TEXT",
              prompt: "She ___ to the office every morning.",
              blankKey: null,
              insertSentence: null,
              refs: [],
              materials: [],
              options: [
                { optionId: optionA, label: "A", body: "walks" },
                { optionId: optionB, label: "B", body: "walk" },
              ],
            },
          ],
          savedAnswers: {
            [snapshotId]: { selectedOptionId: null, version: 0 },
          },
        },
      });
    }
    if (pathname.startsWith(`/api/v1/attempts/${attemptId}/answers/`)) {
      return route.fulfill({ status: 500, json: { title: "Lỗi máy chủ" } });
    }
    return route.fallback();
  });

  await page.goto("/learn/results?status=IN_PROGRESS");
  await page
    .getByRole("link", { name: "Tiếp tục làm bài", exact: true })
    .click();
  await expect(page).toHaveURL(`/learn/practice?attempt=${attemptId}`);
  await page.getByRole("radio").first().check();
  await expect(
    page.getByRole("button", { name: "Thử đồng bộ lại", exact: true })
  ).toBeVisible();

  await page.getByRole("link", { name: /^Câu 1,/ }).click();
  await expect(page).toHaveURL(
    `/learn/practice?attempt=${attemptId}#question-${snapshotId}`
  );
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(`/learn/practice?attempt=${attemptId}`);

  await page.goBack({ timeout: 1500 }).catch(() => {});
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "Đáp án chưa lưu xong", exact: true })
  ).toBeVisible();
  await expect(page).toHaveURL(`/learn/practice?attempt=${attemptId}`);

  await dialog
    .getByRole("button", { name: "Ở lại lưu đáp án", exact: true })
    .click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(`/learn/practice?attempt=${attemptId}`);
  await expect(page.getByRole("radio").first()).toBeChecked();

  await page.goBack({ timeout: 1500 }).catch(() => {});
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(`/learn/practice?attempt=${attemptId}`);
  await dialog
    .getByRole("button", { name: "Rời bài luyện", exact: true })
    .click();
  await expect(page).toHaveURL(/\/learn\/results\?status=IN_PROGRESS$/);
});

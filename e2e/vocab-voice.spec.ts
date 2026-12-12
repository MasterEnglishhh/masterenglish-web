import { expect, test, type Page } from "@playwright/test";
import { admin, learner, mockRoute, mockSession, overflow } from "./helpers";

const WORD_ID = "a1000000-0000-4000-8000-000000000001";
const SUB_ID = "b2000000-0000-4000-8000-000000000002";
const REV_ID = "c3000000-0000-4000-8000-000000000003";
const LEARNER_UUID = "d4000000-0000-4000-8000-000000000004";
const WEBM_BYTES = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03, 0x04]);
const contentAdmin = {
  ...learner,
  id: "e5000000-0000-4000-8000-000000000005",
  email: "giaovien@example.com",
  roles: ["CONTENT_ADMIN"],
};

async function installMockRecorder(page: Page) {
  await page.addInitScript(() => {
    const state = Object.assign(window, { voiceMicrophoneRequests: 0 });
    const fakeTrack = { stop: () => {} };
    const fakeStream = { getTracks: () => [fakeTrack] };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          state.voiceMicrophoneRequests += 1;
          await new Promise((resolve) => setTimeout(resolve, 250));
          return fakeStream;
        },
      },
    });
    class FakeMediaRecorder {
      state = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      static isTypeSupported(type: string) {
        return type.includes("webm");
      }
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        const blob = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4])], {
          type: "audio/webm",
        });
        this.ondataavailable?.({ data: blob });
        this.onstop?.();
      }
    }
    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      value: FakeMediaRecorder,
    });
  });
}

test("học viên thu âm ở chi tiết từ và gửi giáo viên chấm kèm CSRF", async ({ page }) => {
  await installMockRecorder(page);
  await mockSession(page, learner);

  await mockRoute(page, "**/api/v1/auth/csrf", (route) =>
    route.fulfill({ json: { headerName: "X-XSRF-TOKEN", token: "csrf-e2e" } })
  );
  await mockRoute(page, `**/api/v1/vocabulary/words/${WORD_ID}`, (route) =>
    route.fulfill({
      json: {
        id: WORD_ID,
        lemma: "abandon",
        ipa: "/əˈbændən/",
        audioUrl: null,
        senses: [
          {
            id: "s1000000-0000-4000-8000-000000000001",
            cefrLevel: "B2",
            partOfSpeech: "verb",
            meaningVi: "từ bỏ",
            definitionEn: "to leave completely",
            examples: [],
          },
        ],
      },
    })
  );
  await mockRoute(page, `**/api/v1/vocabulary/words/${WORD_ID}/saved-senses`, (route) =>
    route.fulfill({ json: { senseIds: [] } })
  );

  let csrfHeader = "";
  let postSeen = false;
  await mockRoute(page, "**/api/v1/vocabulary/voice-submissions**", async (route) => {
    const req = route.request();
    if (req.method() === "GET") {
      return route.fulfill({
        json: { items: [], page: 0, size: 1, totalItems: 0, totalPages: 0, hasNext: false },
      });
    }
    if (req.method() === "POST") {
      postSeen = true;
      csrfHeader = (await req.headerValue("x-xsrf-token")) ?? "";
      return route.fulfill({
        status: 201,
        json: {
          id: SUB_ID,
          wordId: WORD_ID,
          lemma: "abandon",
          ipa: "/əˈbændən/",
          standardAudioUrl: null,
          voiceAudioUrl: `/api/v1/vocabulary/voice-submissions/${SUB_ID}/audio`,
          mimeType: "audio/webm",
          sizeBytes: 8,
          durationMs: 1200,
          status: "PENDING",
          feedbackNote: null,
          reviewedAt: null,
          createdAt: "2026-12-12T10:00:00Z",
          updatedAt: "2026-12-12T10:00:00Z",
        },
      });
    }
    return route.fallback();
  });

  await page.goto(`/learn/vocabulary?view=words&word=${WORD_ID}`);
  await expect(page.getByRole("heading", { name: "abandon" })).toBeVisible();

  await page.getByRole("button", { name: "Thu âm phát âm" }).dblclick();
  await expect(page.getByRole("button", { name: /Dừng/ })).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "voiceMicrophoneRequests"))).toBe(1);
  await page.getByRole("button", { name: /Dừng/ }).click();
  await expect(page.getByLabel("Thu âm phát âm từ abandon").locator("audio")).toBeVisible();

  await page.getByRole("button", { name: "Gửi giáo viên chấm" }).click();
  await expect(page.getByText("Đã gửi bài thu cho giáo viên chấm.")).toBeVisible();
  await expect(page.getByText("Chờ giáo viên chấm")).toBeVisible();
  expect(postSeen).toBe(true);
  expect(csrfHeader).toBe("csrf-e2e");

  await page.getByRole("button", { name: "Thu âm lượt mới" }).click();
  await expect(page.getByRole("button", { name: /Dừng/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Dừng/ })).toBeHidden({ timeout: 20_000 });
  await expect(page.getByLabel("Thu âm phát âm từ abandon").locator("audio")).toBeVisible();
});

test("học viên xem tab Bài thu của tôi, nghe lại và chuyển sang từ để thu lại", async ({ page }) => {
  await mockSession(page, learner);
  await mockRoute(page, `**/api/v1/vocabulary/words/${WORD_ID}`, (route) =>
    route.fulfill({ json: {
      id: WORD_ID, lemma: "abandon", ipa: "/əˈbændən/", audioUrl: null,
      senses: [{ id: "a1000000-0000-4000-8000-000000000003", cefrLevel: "B2", partOfSpeech: "VERB",
        meaningVi: "từ bỏ", definitionEn: "to leave completely", examples: [] }],
    } })
  );
  await mockRoute(page, `**/api/v1/vocabulary/words/${WORD_ID}/saved-senses`, (route) =>
    route.fulfill({ json: { senseIds: [] } })
  );
  let audioRequested = false;

  await mockRoute(page, `**/api/v1/vocabulary/voice-submissions/${SUB_ID}/audio`, (route) => {
    audioRequested = true;
    return route.fulfill({ status: 200, contentType: "audio/webm", body: WEBM_BYTES });
  });
  await mockRoute(page, "**/api/v1/vocabulary/voice-submissions?**", (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: SUB_ID,
            wordId: WORD_ID,
            lemma: "abandon",
            ipa: "/əˈbændən/",
            standardAudioUrl: null,
            voiceAudioUrl: `/api/v1/vocabulary/voice-submissions/${SUB_ID}/audio`,
            mimeType: "audio/webm",
            sizeBytes: 8,
            durationMs: 2400,
            status: "NEEDS_PRACTICE",
            feedbackNote: "Chú ý nhấn trọng âm âm tiết 2",
            reviewedAt: "2026-12-12T10:05:00Z",
            createdAt: "2026-12-12T10:00:00Z",
            updatedAt: "2026-12-12T10:05:00Z",
          },
        ],
        page: 0,
        size: 10,
        totalItems: 1,
        totalPages: 1,
        hasNext: false,
      },
    })
  );

  await page.goto("/learn/vocabulary?view=voices");
  await expect(page.getByText("abandon")).toBeVisible();
  await page.getByRole("button", { name: "Tất cả", exact: true }).click();
  await expect(page.getByText("abandon")).toBeVisible();
  await expect(page.getByText("Chú ý nhấn trọng âm âm tiết 2")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Nghe bài thu của tôi" }).click();
  await expect(page.locator("audio")).toBeVisible();
  expect(audioRequested).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await overflow(page)).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Mở từ & thu lại" }).click();
  await expect(page).toHaveURL(new RegExp(`/learn/vocabulary\\?view=words&word=${WORD_ID}`));
});

test("giáo viên CONTENT_ADMIN nghe đối chiếu và chấm bài tại /admin/voice-reviews", async ({ page }) => {
  await mockSession(page, contentAdmin);
  let studentAudioFetched = false;
  let standardTicketFetched = false;
  let gradePayload: unknown = null;

  await mockRoute(page, "**/api/v1/auth/csrf", (route) =>
    route.fulfill({ json: { headerName: "X-XSRF-TOKEN", token: "csrf-admin" } })
  );
  await mockRoute(page, `**/api/v1/admin/voice-reviews/${SUB_ID}/audio`, (route) => {
    studentAudioFetched = true;
    return route.fulfill({ status: 200, contentType: "audio/webm", body: WEBM_BYTES });
  });
  await mockRoute(page, `**/api/v1/vocabulary/pronunciations/${REV_ID}/ticket`, (route) => {
    standardTicketFetched = true;
    return route.fulfill({ json: { url: "https://media.example.test/abandon.mp3" } });
  });
  await mockRoute(page, "**/api/v1/admin/voice-reviews**", async (route) => {
    const req = route.request();
    if (req.url().endsWith("/audio")) return route.fallback();
    if (req.method() === "GET") {
      return route.fulfill({
        json: {
          items: gradePayload ? [] : [
            {
              id: SUB_ID,
              userId: LEARNER_UUID,
              learnerEmail: learner.email,
              learnerDisplayName: learner.displayName,
              wordId: WORD_ID,
              lemma: "abandon",
              ipa: "/əˈbændən/",
              standardAudioUrl: `/api/v1/vocabulary/pronunciations/${REV_ID}`,
              voiceAudioUrl: `/api/v1/admin/voice-reviews/${SUB_ID}/audio`,
              mimeType: "audio/webm",
              sizeBytes: 8,
              durationMs: 2500,
              status: "PENDING",
              feedbackNote: null,
              reviewedBy: null,
              reviewerEmail: null,
              reviewerDisplayName: null,
              reviewedAt: null,
              createdAt: "2026-12-12T10:00:00Z",
              updatedAt: "2026-12-12T10:00:00Z",
            },
          ],
          page: 0,
          size: 15,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
        },
      });
    }
    if (req.method() === "PUT") {
      gradePayload = req.postDataJSON();
      return route.fulfill({
        json: {
          id: SUB_ID,
          userId: LEARNER_UUID,
          learnerEmail: learner.email,
          learnerDisplayName: learner.displayName,
          wordId: WORD_ID,
          lemma: "abandon",
          ipa: "/əˈbændən/",
          standardAudioUrl: `/api/v1/vocabulary/pronunciations/${REV_ID}`,
          voiceAudioUrl: `/api/v1/admin/voice-reviews/${SUB_ID}/audio`,
          mimeType: "audio/webm",
          sizeBytes: 8,
          durationMs: 2500,
          status: "NEEDS_PRACTICE",
          feedbackNote: "Chú ý nhấn trọng âm âm tiết 2",
          reviewedBy: contentAdmin.id,
          reviewerEmail: contentAdmin.email,
          reviewerDisplayName: contentAdmin.displayName,
          reviewedAt: "2026-12-12T10:10:00Z",
          createdAt: "2026-12-12T10:00:00Z",
          updatedAt: "2026-12-12T10:10:00Z",
        },
      });
    }
    return route.fallback();
  });

  await page.goto("/admin/voice-reviews");
  await expect(page.getByRole("heading", { name: /Chấm phát âm từ vựng/ })).toBeVisible();
  await expect(page.getByText("abandon")).toBeVisible();
  await page.getByRole("tab", { name: "Chờ chấm", exact: true }).click();
  await expect(page.getByText("abandon")).toBeVisible();
  await page.getByRole("button", { name: "Tìm", exact: true }).click();
  await expect(page.getByText("abandon")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Nghe voice học viên" }).click();
  await expect(page.locator("audio")).toHaveCount(1);
  expect(studentAudioFetched).toBe(true);

  await page.getByRole("button", { name: "Nghe phát âm chuẩn từ abandon" }).click();
  await expect(page.locator("audio")).toHaveCount(2);
  expect(standardTicketFetched).toBe(true);

  await page.getByRole("button", { name: "Cần luyện lại" }).click();
  await page.getByLabel("Ghi chú cho học viên").fill("Chú ý nhấn trọng âm âm tiết 2");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByText("Không có bài thu nào")).toBeVisible();

  expect(gradePayload).toEqual({
    decision: "NEEDS_PRACTICE",
    feedbackNote: "Chú ý nhấn trọng âm âm tiết 2",
    expectedUpdatedAt: "2026-12-12T10:00:00Z",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await overflow(page)).toBeLessThanOrEqual(1);
});

for (const [label, user] of [
  ["SYSTEM_ADMIN", admin],
  ["LEARNER", learner],
] as const) {
  test(`${label} bị chặn truy cập /admin/voice-reviews và không gửi request API`, async ({ page }) => {
    await mockSession(page, user);
    const leakedRequests: string[] = [];
    await page.route("**/api/v1/admin/voice-reviews**", (route) => {
      leakedRequests.push(route.request().url());
      return route.fulfill({ status: 403, json: {} });
    });

    await page.goto("/admin/voice-reviews");
    await expect(page.getByText("403 / TRUY CẬP GIỚI HẠN")).toBeVisible();
    expect(leakedRequests).toEqual([]);
  });
}

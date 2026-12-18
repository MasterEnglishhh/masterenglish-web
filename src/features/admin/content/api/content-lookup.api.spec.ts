import { test, vi } from "vitest";
import assert from "node:assert/strict";
import type { ContentSource } from "./content-lookup.api";
import {
  canEditSource,
  createContentSource,
  searchPublishedSenses,
  setContentSourceAiPermission,
  sourceDraftError,
  toArchivePayload,
  toCreatePayload,
  toUpdatePayload,
  visibleSources,
} from "./content-lookup.api";

/** Thay `fetch`; trả lời CSRF cố định và ghi lại các yêu cầu còn lại. */
async function withFetch(
  handler: (url: string, init?: RequestInit) => Response,
  run: (urls: string[]) => Promise<void>
) {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/auth/csrf"))
        return new Response(
          JSON.stringify({ headerName: "X-XSRF-TOKEN", token: "t" }),
          { status: 200 }
        );
      urls.push(`${init?.method ?? "GET"} ${url}`);
      return handler(url, init);
    }
  );
  try {
    await run(urls);
  } finally {
    globalThis.fetch = original;
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
const senseId1 = "82380ce1-d339-471a-9cb2-9788b8759248";
const senseId2 = "d969f673-c2b5-4b2b-8088-e475868b7509";

test("tìm nghĩa đã xuất bản: mã hóa từ khóa và trải mỗi nghĩa thành một dòng có thể chọn", async () => {
  await withFetch(
    () =>
      json([
        {
          senseId: senseId1,
          lemma: "schedule",
          partOfSpeech: "NOUN",
          cefrLevel: "B1",
          meaningVi: "lịch trình",
        },
        {
          senseId: senseId2,
          lemma: "schedule",
          partOfSpeech: "VERB",
          cefrLevel: "B1",
          meaningVi: "lên lịch",
        },
      ]),
    async (urls) => {
      const res = await searchPublishedSenses(" sched ule&x ");
      assert.deepEqual(urls, [
        "GET /api/v1/admin/content/lookup/senses?q=sched%20ule%26x",
      ]);
      assert.ok(res.ok);
      assert.deepEqual(
        res.data.map((sense) => [
          sense.senseId,
          sense.lemma,
          sense.partOfSpeech,
        ]),
        [
          [senseId1, "schedule", "NOUN"],
          [senseId2, "schedule", "VERB"],
        ]
      );
    }
  );
});

test("tìm nghĩa lỗi máy chủ: trả lỗi để hộp thoại hiện thông báo", async () => {
  await withFetch(
    () => json({ detail: "Lỗi tạm thời" }, 503),
    async () => {
      const res = await searchPublishedSenses("x");
      assert.equal(res.ok, false);
    }
  );
});

test("nghĩa thiếu trường được báo lỗi thay vì làm hỏng bộ chọn", async () => {
  await withFetch(
    () => json([{ senseId: senseId1, lemma: "keep" }]),
    async () => {
      const res = await searchPublishedSenses("keep");
      assert.equal(res.ok, false);
      if (!res.ok) assert.equal(res.error.code, "INVALID_RESPONSE");
    }
  );
});

test("thêm nguồn mới gửi POST tới đúng đường dẫn quản trị", async () => {
  const id = "bfd43b4f-a3d8-4af3-b0e6-c5a99c30350e";
  await withFetch(
    () =>
      json(
        {
          id,
          title: "N",
          sourceType: "EXTERNAL",
          licenseCode: "CC-BY",
          status: "ACTIVE",
          sourceUrl: null,
          author: null,
          createdAt: "2026-11-28T00:00:00Z",
        },
        201
      ),
    async (urls) => {
      const res = await createContentSource({
        title: "N",
        sourceType: "EXTERNAL",
        licenseCode: "CC-BY",
        attribution: "a",
      });
      assert.deepEqual(urls, ["POST /api/v1/admin/content/sources"]);
      assert.ok(res.ok && res.data.id === id);
    }
  );
});

test("sửa nguồn gửi lại đủ metadata đang có, không ghi đè bằng null", () => {
  const source: ContentSource = {
    id: senseId1,
    title: "Cũ",
    sourceType: "EXTERNAL",
    sourceUrl: "https://a.example/x",
    author: "Tác giả A",
    licenseCode: "CC-BY",
    licenseUrl: "https://a.example/l",
    attribution: "Ghi công A",
    permissionNote: "Đã xin phép",
    aiProcessingAllowed: true,
    status: "ACTIVE",
  };
  assert.deepEqual(
    toUpdatePayload(source, {
      title: " Mới ",
      licenseCode: "CC-BY",
      attribution: "Ghi công A",
    }),
    {
      title: "Mới",
      sourceType: "EXTERNAL",
      sourceUrl: "https://a.example/x",
      author: "Tác giả A",
      licenseCode: "CC-BY",
      licenseUrl: "https://a.example/l",
      attribution: "Ghi công A",
      permissionNote: "Đã xin phép",
      status: "ACTIVE",
    }
  );
});

test("form sửa chỉ mở khi API trả đủ metadata giấy phép", () => {
  const legacy = {
    id: senseId1,
    title: "Cũ",
    sourceType: "EXTERNAL",
    licenseCode: "CC-BY",
    status: "ACTIVE",
  } as ContentSource;
  assert.equal(canEditSource(legacy), false);
  assert.equal(
    canEditSource({
      ...legacy,
      sourceUrl: null,
      author: null,
      licenseUrl: null,
      attribution: null,
      permissionNote: null,
      aiProcessingAllowed: false,
    }),
    true
  );
});

const aiSourceId = "9c2b1f3e-4d5a-4b6c-8d7e-1f2a3b4c5d6e";

test("cấp hoặc thu hồi quyền AI gửi PUT đúng đường dẫn, lý do được cắt khoảng trắng", async () => {
  let sent = "";
  await withFetch(
    (_url, init) => {
      sent = String(init?.body);
      return new Response(null, { status: 204 });
    },
    async (urls) => {
      const result = await setContentSourceAiPermission(aiSourceId, {
        allowed: true,
        reason: "  Tác giả đồng ý  ",
      });
      assert.equal(result.ok, true);
      assert.deepEqual(urls, [
        `PUT /api/v1/admin/content/sources/${aiSourceId}/ai-permission`,
      ]);
      assert.deepEqual(JSON.parse(sent), {
        allowed: true,
        reason: "Tác giả đồng ý",
      });
    }
  );
});

test("lý do rỗng hoặc dài 501 ký tự bị chặn trước khi gửi yêu cầu", async () => {
  await withFetch(
    () => new Response(null, { status: 204 }),
    async (urls) => {
      const blank = await setContentSourceAiPermission(aiSourceId, {
        allowed: true,
        reason: "   ",
      });
      const long = await setContentSourceAiPermission(aiSourceId, {
        allowed: false,
        reason: "x".repeat(501),
      });
      assert.equal(blank.ok, false);
      assert.equal(long.ok, false);
      assert.deepEqual(urls, []);
    }
  );
});

test("lý do đúng 500 ký tự vẫn được gửi", async () => {
  await withFetch(
    () => new Response(null, { status: 204 }),
    async (urls) => {
      const result = await setContentSourceAiPermission(aiSourceId, {
        allowed: false,
        reason: "x".repeat(500),
      });
      assert.equal(result.ok, true);
      assert.equal(urls.length, 1);
    }
  );
});

const fullDraft = {
  title: " Giáo trình ",
  sourceType: "SELF_AUTHORED" as const,
  licenseCode: "",
  attribution: "",
  sourceUrl: "",
  author: " Cô An ",
  licenseUrl: "",
  permissionNote: " Tự biên soạn ",
};

test("tạo nguồn tự biên soạn chỉ gửi trường có giá trị", () => {
  assert.deepEqual(toCreatePayload(fullDraft), {
    title: "Giáo trình",
    sourceType: "SELF_AUTHORED",
    author: "Cô An",
    permissionNote: "Tự biên soạn",
  });
});

test("form nguồn chặn đúng những gì máy chủ sẽ không cho xuất bản", () => {
  assert.equal(sourceDraftError(fullDraft, "add"), null);
  assert.match(
    sourceDraftError({ ...fullDraft, title: " " }, "add") ?? "",
    /tên nguồn/i
  );
  assert.match(
    sourceDraftError({ ...fullDraft, permissionNote: "" }, "add") ?? "",
    /giấy phép|cấp phép/i
  );
  assert.match(
    sourceDraftError({ ...fullDraft, sourceType: "EXTERNAL" }, "add") ?? "",
    /ghi công/i
  );
  assert.match(
    sourceDraftError({ ...fullDraft, sourceUrl: "ftp://x" }, "add") ?? "",
    /http/i
  );
  assert.match(
    sourceDraftError({ ...fullDraft, licenseUrl: "abc" }, "edit") ?? "",
    /http/i
  );
  // Sửa nguồn cũ còn thiếu giấy phép vẫn được lưu.
  assert.equal(
    sourceDraftError({ ...fullDraft, permissionNote: "" }, "edit"),
    null
  );
});

test("sửa nguồn ghi đè các trường người dùng đổi, để trống thì xóa", () => {
  const source: ContentSource = {
    id: senseId1,
    title: "Cũ",
    sourceType: "EXTERNAL",
    sourceUrl: "https://a.example/x",
    author: "Tác giả A",
    licenseCode: "CC-BY",
    licenseUrl: null,
    attribution: "Ghi công A",
    permissionNote: null,
    status: "ACTIVE",
  };
  const payload = toUpdatePayload(source, {
    ...fullDraft,
    sourceUrl: "https://b.example/y",
  });
  assert.equal(payload.sourceType, "SELF_AUTHORED");
  assert.equal(payload.sourceUrl, "https://b.example/y");
  assert.equal(payload.author, "Cô An");
  assert.equal(payload.permissionNote, "Tự biên soạn");
  assert.equal(payload.licenseCode, null);
  assert.equal(payload.attribution, null);
});

test("lưu trữ nguồn giữ nguyên metadata và chuyển trạng thái sang ARCHIVED", () => {
  const source: ContentSource = {
    id: senseId1,
    title: " Cambridge ",
    sourceType: "EXTERNAL",
    sourceUrl: "https://a.example/x",
    author: "Tác giả A",
    licenseCode: "CC-BY",
    licenseUrl: "https://a.example/l",
    attribution: "Ghi công A",
    permissionNote: "Đã xin phép",
    status: "ACTIVE",
  };
  assert.deepEqual(toArchivePayload(source), {
    title: "Cambridge",
    sourceType: "EXTERNAL",
    sourceUrl: "https://a.example/x",
    author: "Tác giả A",
    licenseCode: "CC-BY",
    licenseUrl: "https://a.example/l",
    attribution: "Ghi công A",
    permissionNote: "Đã xin phép",
    status: "ARCHIVED",
  });
});

test("lọc nguồn hiển thị: ẩn nguồn ARCHIVED trừ khi đang được chọn", () => {
  const active: ContentSource = {
    id: senseId1,
    title: "A",
    sourceType: "EXTERNAL",
    licenseCode: "CC-BY",
    status: "ACTIVE",
  };
  const archived: ContentSource = {
    id: senseId2,
    title: "B",
    sourceType: "EXTERNAL",
    licenseCode: "CC-BY",
    status: "ARCHIVED",
  };
  assert.deepEqual(
    visibleSources([active, archived], "").map((s) => s.id),
    [senseId1]
  );
  assert.deepEqual(
    visibleSources([active, archived], senseId2).map((s) => s.id),
    [senseId1, senseId2]
  );
});

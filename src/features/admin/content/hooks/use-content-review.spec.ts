import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ContentItem } from "../model/content.model";
import { useContentReview } from "./use-content-review";

type ApiCallResult = {
  ok: boolean;
  data?: unknown;
  error?: { message: string };
};

const calls: [string, ...unknown[]][] = [];
let mockActionResult: ApiCallResult = { ok: true, data: {} };
let mockDetailResult: ApiCallResult = {
  ok: true,
  data: { revisionId: "rev-1", version: 1, sourceIds: [], data: {} },
};
let mockUpdateDraftResult: ApiCallResult | null = null;

vi.mock("../api/content.api", () => ({
  fetchContentItemDetail: async () => mockDetailResult,
  fetchContentRevisions: async () => ({ ok: true, data: { items: [] } }),
  validateContentRevision: async () => ({
    ok: true,
    data: { valid: true, errors: [] },
  }),
  updateDraftRevision: async (...args: unknown[]) => {
    calls.push(["update", ...args]);
    return mockUpdateDraftResult ?? mockActionResult;
  },
  submitContentRevision: async (...args: unknown[]) => {
    calls.push(["submit", ...args]);
    return mockActionResult;
  },
  approveContentRevision: async (...args: unknown[]) => {
    calls.push(["approve", ...args]);
    return mockActionResult;
  },
  rejectContentRevision: async (...args: unknown[]) => {
    calls.push(["reject", ...args]);
    return mockActionResult;
  },
  publishContentRevision: async (...args: unknown[]) => {
    calls.push(["publish", ...args]);
    return mockActionResult;
  },
  archiveContentItem: async (...args: unknown[]) => {
    calls.push(["archive", ...args]);
    return mockActionResult;
  },
  unpublishContentItem: async (...args: unknown[]) => {
    calls.push(["unpublish", ...args]);
    return mockActionResult;
  },
  createRevisionFromPublished: async (...args: unknown[]) => {
    calls.push(["createRevision", ...args]);
    return mockActionResult;
  },
}));

const baseItem: ContentItem = {
  id: "item-1",
  code: "c1",
  title: "Test",
  type: "WORD",
  module: "VOCABULARY",
  status: "IN_REVIEW",
  versionNo: 1,
  latestRevisionId: "rev-1",
  summary: "",
  author: "Admin",
  updatedAt: "2026-12-01T00:00:00Z",
};

describe("useContentReview", () => {
  beforeEach(() => {
    calls.length = 0;
    mockActionResult = { ok: true, data: {} };
    mockDetailResult = {
      ok: true,
      data: { revisionId: "rev-1", version: 1, sourceIds: [], data: {} },
    };
    mockUpdateDraftResult = null;
  });

  function mount(item: ContentItem = baseItem) {
    const events: string[] = [];
    const mounted = renderHook(() =>
      useContentReview(
        item,
        () => events.push("reload"),
        () => events.push("close")
      )
    );
    return { ...mounted, events };
  }

  it("từ chối mà không có lý do: hiện lỗi trong hộp thoại và không gọi máy chủ", async () => {
    const { result } = mount();
    await act(async () => result.current.reject());
    assert.equal(calls.length, 0);
    assert.match(
      result.current.error ?? "",
      /Bắt buộc nhập ghi chú lý do từ chối/
    );
  });

  it("từ chối kèm lý do: gửi lý do đã cắt khoảng trắng, rồi tải lại và đóng hộp thoại", async () => {
    const { result, events } = mount();
    await act(async () => result.current.setReviewNote("  Sai phiên âm  "));
    await act(async () => result.current.reject());
    assert.deepEqual(calls, [["reject", "rev-1", "Sai phiên âm"]]);
    assert.deepEqual(events, ["reload", "close"]);
    assert.equal(result.current.error, null);
  });

  it("duyệt không ghi chú dùng ghi chú mặc định", async () => {
    const { result } = mount();
    await act(async () => result.current.approve());
    assert.deepEqual(calls, [["approve", "rev-1", "Đạt chuẩn xuất bản"]]);
  });

  it("mục chưa có mã phiên bản: báo lỗi, không gọi gửi duyệt hay xuất bản", async () => {
    mockDetailResult = { ok: false, error: { message: "not loaded" } };
    const { result } = mount({ ...baseItem, latestRevisionId: null });
    await act(async () => result.current.publish());
    await act(async () => result.current.submitForReview());
    assert.equal(calls.length, 0);
    assert.match(result.current.error ?? "", /mã phiên bản/);
  });

  it("lưu trữ cần hai lần bấm và bắt buộc có lý do", async () => {
    const { result, events } = mount();
    await act(async () => result.current.archive());
    assert.equal(result.current.isArchiving, true);
    assert.equal(calls.length, 0);
    await act(async () => result.current.setArchiveReason("   "));
    await act(async () => result.current.archive());
    assert.match(result.current.error ?? "", /lý do lưu trữ/);
    assert.equal(calls.length, 0);
    await act(async () => result.current.setArchiveReason("Hết bản quyền"));
    await act(async () => result.current.archive());
    assert.deepEqual(calls, [["archive", "item-1", "Hết bản quyền"]]);
    assert.deepEqual(events, ["reload", "close"]);
  });

  it("ngừng xuất bản cần hai lần bấm", async () => {
    const { result } = mount();
    await act(async () => result.current.unpublish());
    assert.equal(calls.length, 0);
    await act(async () => result.current.unpublish());
    assert.deepEqual(calls, [["unpublish", "item-1", "Ngừng xuất bản"]]);
  });

  it("máy chủ từ chối: hiện thông báo của máy chủ, không đóng hộp thoại", async () => {
    mockActionResult = { ok: false, error: { message: "Phiên bản đã đổi." } };
    const { result, events } = mount();
    await act(async () => result.current.publish());
    assert.equal(result.current.error, "Phiên bản đã đổi.");
    assert.equal(result.current.isSubmitting, false);
    assert.deepEqual(events, []);
  });

  it("lưu bản nháp từ form: gửi đúng dữ liệu và phiên bản; máy chủ từ chối thì vẫn ở chế độ sửa", async () => {
    mockDetailResult = {
      ok: true,
      data: {
        revisionId: "rev-1",
        version: 3,
        sourceIds: ["src-1"],
        data: { lemma: "keep" },
        changeSummary: null,
      },
    };
    let accept = false;
    mockUpdateDraftResult = { ok: false, error: { message: "Sai phiên bản" } };
    const { result } = mount();
    await act(async () => {});
    await act(async () => result.current.setEditingDraft(true));
    await act(async () => result.current.saveDraft({ lemma: "kept" }));
    assert.deepEqual(calls[0], [
      "update",
      "rev-1",
      {
        expectedVersion: 3,
        data: { lemma: "kept" },
        sourceIds: ["src-1"],
        changeSummary: undefined,
      },
    ]);
    assert.equal(result.current.error, "Sai phiên bản");
    assert.equal(result.current.editingDraft, true);

    accept = true;
    mockUpdateDraftResult = accept
      ? { ok: true, data: {} }
      : mockUpdateDraftResult;
    await act(async () => result.current.saveDraft({ lemma: "kept" }));
    assert.equal(result.current.editingDraft, false);
  });
});

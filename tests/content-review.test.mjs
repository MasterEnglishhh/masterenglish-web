import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { act, loadHook, mountHook } from "./helpers/load-hook.mjs";

const mounted = [];
afterEach(async () => {
  for (const fixture of mounted.splice(0)) await fixture.close();
});

async function setup({ item = { id: "item-1", latestRevisionId: "rev-1" }, result = { success: true } } = {}) {
  const calls = [];
  const record = (name) => async (...args) => {
    calls.push([name, ...args]);
    return result;
  };
  const mocks = {
    submitContentRevision: record("submit"),
    approveContentRevision: record("approve"),
    rejectContentRevision: record("reject"),
    publishContentRevision: record("publish"),
    archiveContentItem: record("archive"),
    unpublishContentItem: record("unpublish"),
  };
  const useContentReview = loadHook("src/features/admin/content/hooks/use-content-review.ts", "useContentReview", mocks);
  return { calls, useContentReview, item };
}

/** Hook nhận tham số vị trí nên được gắn qua một hàm bọc. */
async function mount(options) {
  const base = await setup(options);
  const events = [];
  const hook = () => base.useContentReview(base.item, () => events.push("reload"), () => events.push("close"));
  const fixture = await mountHook(hook, {});
  mounted.push(fixture);
  const run = (fn) => act(async () => fn(fixture.current()));
  return { fixture, events, calls: base.calls, run };
}

test("từ chối mà không có lý do: hiện lỗi trong hộp thoại và không gọi máy chủ", async () => {
  const { fixture, calls, run } = await mount();
  await run((h) => h.reject());
  assert.equal(calls.length, 0);
  assert.match(fixture.current().error, /Bắt buộc nhập ghi chú lý do từ chối/);
});

test("từ chối kèm lý do: gửi lý do đã cắt khoảng trắng, rồi tải lại và đóng hộp thoại", async () => {
  const { fixture, events, calls, run } = await mount();
  await run((h) => h.setReviewNote("  Sai phiên âm  "));
  await run((h) => h.reject());
  assert.deepEqual(calls, [["reject", "rev-1", "Sai phiên âm"]]);
  assert.deepEqual(events, ["reload", "close"]);
  assert.equal(fixture.current().error, null);
});

test("duyệt không ghi chú dùng ghi chú mặc định", async () => {
  const { calls, run } = await mount();
  await run((h) => h.approve());
  assert.deepEqual(calls, [["approve", "rev-1", "Đạt chuẩn xuất bản"]]);
});

test("mục chưa có mã phiên bản: báo lỗi, không gọi gửi duyệt hay xuất bản", async () => {
  const { fixture, calls, run } = await mount({ item: { id: "item-1", latestRevisionId: null } });
  await run((h) => h.publish());
  await run((h) => h.submitForReview());
  assert.equal(calls.length, 0);
  assert.match(fixture.current().error, /mã phiên bản/);
});

test("lưu trữ cần hai lần bấm và bắt buộc có lý do", async () => {
  const { fixture, calls, events, run } = await mount();
  await run((h) => h.archive());
  assert.equal(fixture.current().isArchiving, true);
  assert.equal(calls.length, 0);
  await run((h) => h.setArchiveReason("   "));
  await run((h) => h.archive());
  assert.match(fixture.current().error, /lý do lưu trữ/);
  assert.equal(calls.length, 0);
  await run((h) => h.setArchiveReason("Hết bản quyền"));
  await run((h) => h.archive());
  assert.deepEqual(calls, [["archive", "item-1", "Hết bản quyền"]]);
  assert.deepEqual(events, ["reload", "close"]);
});

test("ngừng xuất bản cần hai lần bấm", async () => {
  const { calls, run } = await mount();
  await run((h) => h.unpublish());
  assert.equal(calls.length, 0);
  await run((h) => h.unpublish());
  assert.deepEqual(calls, [["unpublish", "item-1", "Ngừng xuất bản"]]);
});

test("máy chủ từ chối: hiện thông báo của máy chủ, không đóng hộp thoại", async () => {
  const { fixture, events, run } = await mount({ result: { success: false, error: { message: "Phiên bản đã đổi." } } });
  await run((h) => h.publish());
  assert.equal(fixture.current().error, "Phiên bản đã đổi.");
  assert.equal(fixture.current().isSubmitting, false);
  assert.deepEqual(events, []);
});

test("lưu bản nháp từ form: gửi đúng dữ liệu và phiên bản; máy chủ từ chối thì vẫn ở chế độ sửa", async () => {
  const sent = [];
  let accept = false;
  const useContentReview = loadHook("src/features/admin/content/hooks/use-content-review.ts", "useContentReview", {
    fetchContentItemDetail: async () => ({
      success: true,
      data: { revisionId: "rev-1", version: 3, sourceIds: ["src-1"], data: { lemma: "keep" }, changeSummary: null },
    }),
    fetchContentRevisions: async () => ({ success: true, data: { items: [] } }),
    updateDraftRevision: async (...args) => {
      sent.push(args);
      return accept ? { success: true } : { success: false, error: { message: "Sai phiên bản" } };
    },
  });
  const fixture = await mountHook(() => useContentReview({ id: "item-1", latestRevisionId: "rev-1" }, () => {}, () => {}), {});
  mounted.push(fixture);
  const run = (fn) => act(async () => fn(fixture.current()));
  await run((h) => h.setEditingDraft(true));
  await run((h) => h.saveDraft({ lemma: "kept" }));
  assert.deepEqual(sent[0], ["rev-1", { expectedVersion: 3, data: { lemma: "kept" }, sourceIds: ["src-1"], changeSummary: undefined }]);
  assert.equal(fixture.current().error, "Sai phiên bản");
  assert.equal(fixture.current().editingDraft, true);
  accept = true;
  await run((h) => h.saveDraft({ lemma: "kept" }));
  assert.equal(fixture.current().editingDraft, false);
});

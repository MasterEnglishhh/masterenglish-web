"use client";

import { useCallback, useEffect, useState } from "react";
import {
  approveContentRevision,
  archiveContentItem,
  publishContentRevision,
  rejectContentRevision,
  submitContentRevision,
} from "../lib/admin-client";
import {
  createRevisionFromPublished,
  fetchContentItemDetail,
  fetchContentRevisions,
  unpublishContentItem,
  updateDraftRevision,
  validateContentRevision,
} from "../lib/admin-content-client";
import type {
  AdminContentDetail,
  AdminRevisionHistory,
  AdminValidationResult,
  ContentItem,
} from "../types/content-ops";

export function useContentReview(
  item: ContentItem,
  onReload: () => void,
  onClose: () => void
) {
  const [reviewNote, setReviewNote] = useState("");
  const [archiveReason, setArchiveReason] = useState("");
  const [isArchiving, setIsArchiving] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminContentDetail | null>(null);
  const [revisions, setRevisions] = useState<AdminRevisionHistory[]>([]);
  const [validation, setValidation] = useState<AdminValidationResult | null>(
    null
  );
  const [editingDraft, setEditingDraft] = useState(false);
  const [changeSummary, setChangeSummary] = useState("");
  const [draftSourceIds, setDraftSourceIds] = useState<string[]>([]);
  const revisionId = detail?.revisionId ?? item.latestRevisionId;

  const loadDetail = useCallback(async () => {
    if (typeof fetchContentItemDetail !== "function") return;
    const [dRes, rRes] = await Promise.all([
      fetchContentItemDetail(item.id),
      typeof fetchContentRevisions === "function"
        ? fetchContentRevisions(item.id, 0, 10)
        : Promise.resolve({ success: false as const, error: { code: "", message: "", status: 0 } }),
    ]);
    if (dRes.success) {
      setDetail(dRes.data);
      setChangeSummary(dRes.data.changeSummary ?? "");
      setDraftSourceIds(dRes.data.sourceIds ?? []);
    } else {
      setError(`Không tải được nội dung chi tiết. ${dRes.error.message}`);
    }
    if (rRes.success) setRevisions(rRes.data.items);
  }, [item.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải chi tiết & lịch sử khi mở hộp thoại
    void loadDetail();
  }, [loadDetail]);

  async function run(
    call: () => Promise<{ success: boolean; error?: { message: string } }>,
    closeAfter = true
  ) {
    setIsSubmitting(true);
    setError(null);
    const res = await call();
    setIsSubmitting(false);
    if (res.success) {
      onReload();
      if (closeAfter) onClose();
      else void loadDetail();
    } else {
      setError(res.error?.message ?? "Thao tác không thành công.");
    }
  }

  function onRevision(
    call: (
      id: string
    ) => Promise<{ success: boolean; error?: { message: string } }>
  ) {
    if (!revisionId) {
      setError("Không tìm thấy mã phiên bản (Revision ID).");
      return;
    }
    void run(() => call(revisionId));
  }

  async function runValidate() {
    if (!revisionId) {
      setError("Không tìm thấy mã phiên bản (Revision ID).");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const res = await validateContentRevision(revisionId);
    setIsSubmitting(false);
    if (res.success) setValidation(res.data);
    else setError(res.error.message);
  }

  /** Lưu dữ liệu đã dựng từ form hoặc JSON; lỗi máy chủ giữ nguyên chế độ sửa. */
  async function saveDraft(data: Record<string, unknown>) {
    if (!detail || !revisionId) return;
    let saved = false;
    await run(
      async () => {
        const res = await updateDraftRevision(revisionId, {
          expectedVersion: detail.version,
          data,
          sourceIds: draftSourceIds,
          changeSummary: changeSummary.trim() || undefined,
        });
        saved = res.success;
        return res;
      },
      false
    );
    if (saved) setEditingDraft(false);
  }

  return {
    reviewNote,
    setReviewNote,
    archiveReason,
    setArchiveReason,
    isArchiving,
    isSubmitting,
    error,
    detail,
    revisions,
    validation,
    editingDraft,
    setEditingDraft,
    changeSummary,
    setChangeSummary,
    draftSourceIds,
    setDraftSourceIds,
    runValidate,
    saveDraft,
    createNewRevision: () =>
      void run(
        () =>
          createRevisionFromPublished(item.id, {
            baseRevisionId: detail?.revisionId,
            expectedItemVersion: detail?.itemVersion,
            changeSummary: reviewNote.trim() || "Tạo bản nháp cập nhật mới",
          }),
        false
      ),
    isUnpublishing,
    unpublish: () => {
      if (!isUnpublishing) {
        setIsUnpublishing(true);
        return;
      }
      void run(() =>
        unpublishContentItem(item.id, reviewNote.trim() || "Ngừng xuất bản")
      );
    },
    submitForReview: () => onRevision(submitContentRevision),
    approve: () =>
      onRevision((id) =>
        approveContentRevision(id, reviewNote || "Đạt chuẩn xuất bản")
      ),
    reject: () => {
      if (!reviewNote.trim()) {
        setError("Bắt buộc nhập ghi chú lý do từ chối yêu cầu sửa đổi.");
        return;
      }
      onRevision((id) => rejectContentRevision(id, reviewNote.trim()));
    },
    publish: () => onRevision(publishContentRevision),
    archive: () => {
      if (!isArchiving) {
        setIsArchiving(true);
        return;
      }
      if (!archiveReason.trim()) {
        setError("Nhập lý do lưu trữ/thu hồi nội dung.");
        return;
      }
      void run(() => archiveContentItem(item.id, archiveReason.trim()));
    },
  };
}

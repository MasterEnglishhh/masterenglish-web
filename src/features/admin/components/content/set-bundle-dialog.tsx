"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { runSetBundle, type BundleResult } from "../../lib/admin-content-client";
import type { ContentItem } from "../../types/content-ops";

const ACTIONS = {
  submit: { label: "Gửi duyệt cả bộ", done: "Đã gửi duyệt" },
  publish: { label: "Duyệt và xuất bản cả bộ", done: "Đã xuất bản" },
} as const;

/** Gửi duyệt hoặc xuất bản mọi mục trong một bộ đề; mỗi thao tác cần bấm xác nhận. */
export function SetBundleDialog({
  item,
  onClose,
  onReload,
}: {
  item: ContentItem;
  onClose: () => void;
  onReload: () => void;
}) {
  const [confirming, setConfirming] = useState<keyof typeof ACTIONS | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ action: keyof typeof ACTIONS; result: BundleResult } | null>(
    null,
  );

  async function run(action: keyof typeof ACTIONS) {
    if (confirming !== action) return setConfirming(action);
    setConfirming(null);
    setBusy(true);
    setError(null);
    setOutcome(null);
    const res = await runSetBundle(item.id, action);
    setBusy(false);
    if (!res.success) return setError(res.error.message);
    setOutcome({ action, result: res.data });
    if (res.data.success) onReload();
  }

  return (
    <Dialog
      kicker="CẢ BỘ ĐỀ"
      title={item.title}
      description={
        <p className="admin-modal-note">
          Áp dụng cho bộ đề và mọi câu, nhóm bên trong. Người soạn không tự duyệt được bài của
          mình.
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      {error && (
        <div role="alert" className="form-alert-error">
          {error}
        </div>
      )}
      <div className="admin-form-actions">
        {(Object.keys(ACTIONS) as (keyof typeof ACTIONS)[]).map((action) => (
          <button
            key={action}
            type="button"
            className={action === "publish" ? "btn-lime btn-sm" : "btn-ghost btn-sm"}
            disabled={busy}
            onClick={() => void run(action)}
          >
            {confirming === action ? `Xác nhận: ${ACTIONS[action].label}` : ACTIONS[action].label}
          </button>
        ))}
      </div>
      {busy && (
        <p role="status" className="admin-modal-note">
          Đang xử lý...
        </p>
      )}
      {outcome?.result.success && (
        <p role="status" className="admin-preview-meta">
          {ACTIONS[outcome.action].done} {outcome.result.processed} mục.
        </p>
      )}
      {outcome && !outcome.result.success && (
        <div role="alert" className="form-alert-error">
          <p>Chưa thực hiện được, không có mục nào được xuất bản:</p>
          <ul>
            {outcome.result.issues.map((issue) => (
              <li key={`${issue.itemId}-${issue.message}`}>
                <strong>{issue.code}</strong>: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}

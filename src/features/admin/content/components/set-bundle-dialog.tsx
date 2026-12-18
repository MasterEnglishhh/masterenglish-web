"use client";

import { useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { runSetBundle, type BundleResult } from "../api/content.api";
import { ADMIN_NOTE_CLASS } from "../drafts/editor/draft-field";
import type { ContentItem } from "../model/content.model";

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
  const [confirming, setConfirming] = useState<keyof typeof ACTIONS | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{
    action: keyof typeof ACTIONS;
    result: BundleResult;
  } | null>(null);

  async function run(action: keyof typeof ACTIONS) {
    if (confirming !== action) return setConfirming(action);
    setConfirming(null);
    setBusy(true);
    setError(null);
    setOutcome(null);
    const res = await runSetBundle(item.id, action);
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setOutcome({ action, result: res.data });
    if (res.data.success) onReload();
  }

  return (
    <Dialog
      kicker="CẢ BỘ ĐỀ"
      title={item.title}
      description={
        <p className={ADMIN_NOTE_CLASS}>
          Áp dụng cho bộ đề và mọi câu, nhóm bên trong. Người soạn không tự
          duyệt được bài của mình.
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      <div className="space-y-4">
        {error && <ErrorState variant="inline" message={error} />}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ACTIONS) as (keyof typeof ACTIONS)[]).map((action) => (
            <Button
              key={action}
              variant={action === "publish" ? "lime" : "ghost"}
              size="sm"
              disabled={busy}
              onClick={() => void run(action)}
            >
              {confirming === action
                ? `Xác nhận: ${ACTIONS[action].label}`
                : ACTIONS[action].label}
            </Button>
          ))}
        </div>
        {busy && (
          <p role="status" className={ADMIN_NOTE_CLASS}>
            Đang xử lý...
          </p>
        )}
        {outcome?.result.success && (
          <p
            role="status"
            className="rounded-card-sm border-mint bg-mint/50 text-success-ink border px-3.5 py-2.5 text-sm font-semibold"
          >
            {ACTIONS[outcome.action].done} {outcome.result.processed} mục.
          </p>
        )}
        {outcome && !outcome.result.success && (
          <div
            role="alert"
            className="rounded-card-md bg-danger-soft text-danger-ink border border-[rgba(192,57,43,0.28)] p-3.5 text-sm"
          >
            <p className="m-0 font-bold">
              Chưa thực hiện được, không có mục nào được xuất bản:
            </p>
            <ul className="mt-2 mb-0 list-disc space-y-1 pl-5">
              {outcome.result.issues.map((issue) => (
                <li key={`${issue.itemId}-${issue.message}`}>
                  <strong>{issue.code}</strong>: {issue.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}

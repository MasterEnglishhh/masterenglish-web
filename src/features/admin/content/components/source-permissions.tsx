"use client";

import { useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/forms/textarea";
import { useAuthSession } from "@/features/auth";
import { setContentSourceAiPermission } from "../api/content-lookup.api";
import {
  ADMIN_LIST_CLASS,
  ADMIN_NOTE_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
  DraftRow,
} from "../drafts/editor/draft-field";
import { useContentSources } from "../hooks/use-content-sources";

/** Danh sách nguồn và quyền AI của từng nguồn. Chỉ SYSTEM_ADMIN thấy nút cấp và thu hồi; backend vẫn kiểm tra quyền. */
export function SourcePermissions() {
  const { user } = useAuthSession();
  const isSystemAdmin = user?.roles.includes("SYSTEM_ADMIN") ?? false;
  const { sources, isLoading, error, reload } = useContentSources();
  const [sourceId, setSourceId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function change(allowed: boolean) {
    setBusy(true);
    setMessage(null);
    const result = await setContentSourceAiPermission(sourceId, {
      allowed,
      reason,
    });
    setBusy(false);
    if (result.ok) {
      setReason("");
      setMessage({
        ok: true,
        text: allowed
          ? "Đã cấp quyền AI cho nguồn."
          : "Đã thu hồi quyền AI của nguồn.",
      });
      await reload();
    } else {
      setMessage({ ok: false, text: result.error.message });
    }
  }

  return (
    <section
      className="glass-card rounded-card-lg space-y-4 p-6"
      aria-labelledby="source-permissions-title"
    >
      <div>
        <h2
          id="source-permissions-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
        >
          Quyền dùng AI của nguồn
        </h2>
      </div>
      <div className="space-y-4">
        <p className={ADMIN_NOTE_CLASS}>
          Quyền AI quyết định nguồn có được xử lý bằng AI hay không. Đổi loại
          nguồn, đường dẫn, tác giả, mã hoặc đường dẫn giấy phép, dòng ghi công,
          ghi chú quyền hoặc trạng thái sẽ tự thu hồi quyền AI.
        </p>
        {error && (
          <ErrorState message={error} onRetry={reload} variant="inline" />
        )}
        {isLoading ? (
          <p role="status" className={ADMIN_NOTE_CLASS}>
            Đang tải nguồn...
          </p>
        ) : (
          <ul className={ADMIN_LIST_CLASS}>
            {sources.map((source) => (
              <li key={source.id} className="text-ink">
                <strong>{source.title}</strong>:{" "}
                {source.aiProcessingAllowed
                  ? "Đã cấp quyền AI"
                  : "Chưa cấp quyền AI"}
              </li>
            ))}
          </ul>
        )}
        {isSystemAdmin && sources.length > 0 && (
          <form
            className="space-y-3.5"
            onSubmit={(event) => event.preventDefault()}
            aria-busy={busy}
          >
            <DraftRow>
              <DraftField label="Nguồn">
                <select
                  className={ADMIN_SELECT_CLASS}
                  value={sourceId}
                  onChange={(event) => setSourceId(event.target.value)}
                >
                  <option value="">Chọn nguồn</option>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.title}
                    </option>
                  ))}
                </select>
              </DraftField>
              <DraftField label="Lý do · 1–500 ký tự">
                <Textarea
                  rows={2}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </DraftField>
            </DraftRow>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={busy || !sourceId}
                onClick={() => void change(true)}
              >
                Cấp quyền AI
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy || !sourceId}
                onClick={() => void change(false)}
              >
                Thu hồi quyền AI
              </Button>
            </div>
            {message && (
              <p
                role={message.ok ? "status" : "alert"}
                className={
                  message.ok
                    ? "text-success-ink text-sm font-semibold"
                    : "text-danger text-sm font-semibold"
                }
              >
                {message.text}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}

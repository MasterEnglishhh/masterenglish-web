"use client";

import { useState } from "react";
import { useAuthSession } from "@/features/auth";
import { ErrorState } from "@/components/error-state";
import { useContentSources } from "../../hooks/use-content-sources";
import { setContentSourceAiPermission } from "../../lib/content-lookup-client";

/** Danh sách nguồn và quyền AI của từng nguồn. Chỉ SYSTEM_ADMIN thấy nút cấp và thu hồi; backend vẫn kiểm tra quyền. */
export function SourcePermissions() {
  const { user } = useAuthSession();
  const isSystemAdmin = user?.roles.includes("SYSTEM_ADMIN") ?? false;
  const { sources, isLoading, error, reload } = useContentSources();
  const [sourceId, setSourceId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function change(allowed: boolean) {
    setBusy(true);
    setMessage(null);
    const result = await setContentSourceAiPermission(sourceId, { allowed, reason });
    setBusy(false);
    if (result.success) {
      setReason("");
      setMessage({
        ok: true,
        text: allowed ? "Đã cấp quyền AI cho nguồn." : "Đã thu hồi quyền AI của nguồn.",
      });
      await reload();
    } else {
      setMessage({ ok: false, text: result.error.message });
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="source-permissions-title">
      <h2 id="source-permissions-title">Quyền dùng AI của nguồn</h2>
      <p>
        Quyền AI quyết định nguồn có được xử lý bằng AI hay không. Đổi loại nguồn, đường dẫn, tác giả,
        mã hoặc đường dẫn giấy phép, dòng ghi công, ghi chú quyền hoặc trạng thái sẽ tự thu hồi quyền AI.
      </p>
      {error && <ErrorState message={error} onRetry={reload} variant="inline" />}
      {isLoading ? (
        <p role="status">Đang tải nguồn...</p>
      ) : (
        <ul>
          {sources.map((source) => (
            <li key={source.id}>
              <strong>{source.title}</strong>
              {source.licenseCode ? ` (${source.licenseCode})` : ""}:{" "}
              {source.aiProcessingAllowed ? "Đã cấp quyền AI" : "Chưa cấp quyền AI"}
            </li>
          ))}
        </ul>
      )}
      {isSystemAdmin && sources.length > 0 && (
        <form onSubmit={(event) => event.preventDefault()} aria-busy={busy}>
          <label>
            <span>Nguồn</span>
            <select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
              <option value="">Chọn nguồn</option>
              {sources.map((source) => (
                <option key={source.id} value={source.id}>
                  {source.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Lý do (1–500 ký tự)</span>
            <textarea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <div className="admin-tabs">
            <button type="button" className="btn-primary" disabled={busy || !sourceId} onClick={() => void change(true)}>
              Cấp quyền AI
            </button>
            <button type="button" className="btn-ghost" disabled={busy || !sourceId} onClick={() => void change(false)}>
              Thu hồi quyền AI
            </button>
          </div>
          {message && <p role={message.ok ? "status" : "alert"}>{message.text}</p>}
        </form>
      )}
    </section>
  );
}

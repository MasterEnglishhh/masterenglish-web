"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pagination } from "@/components/ui/pagination";
import { useAuthSession } from "@/features/auth";
import { isUuid } from "@/lib/http/api-validation";
import { createLatestRequestTracker } from "@/lib/http/latest-request";
import {
  canConfirmImport,
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
  reviewImportJob,
  type ConfirmImportJobResult,
  type ImportJobRowView,
  type ImportJobView,
  type ImportReviewAction,
} from "../lib/admin-import-client";
import {
  summarizeRevisionStatuses,
  toImportModalItem,
} from "./import-ui-helpers";
import type { ContentItem } from "../types/content-ops";
import { ContentPreviewModal } from "../components/content/content-preview-modal";
import { ImportHistory } from "./import-history";
import { ImportPrepPanel } from "./import-prep-panel";
import { ImportReviewActions } from "./import-review-actions";
import { ImportRowsTable } from "./import-rows-table";

const REVIEW_MESSAGES = {
  submit: ["Đã gửi duyệt", "Đợt này không còn bản nháp để gửi duyệt."],
  approve: ["Đã duyệt", "Đợt này không có nội dung nào đang chờ duyệt."],
  publish: ["Đã xuất bản", "Đợt này không còn nội dung cần xuất bản."],
};

function failureText(code: string | null): string {
  if (code === "ALL_ROWS_INVALID") {
    return "Toàn bộ các dòng đều lỗi nên chưa thể tạo bản nháp. Kiểm tra từng dòng ở bảng bên dưới rồi tải lên lại.";
  }
  return `Lượt import thất bại${code ? ` · ${code}` : ""}.`;
}

export function AdminImport() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const isSystemAdmin = Boolean(user?.roles?.includes("SYSTEM_ADMIN"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<ImportJobView | null>(null);
  const [rows, setRows] = useState<ImportJobRowView[]>([]);
  const [rowStatus, setRowStatus] = useState("ALL");
  const [rowPage, setRowPage] = useState(1);
  const [rowPages, setRowPages] = useState(1);
  const [confirmResult, setConfirmResult] = useState<ConfirmImportJobResult | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const rowsTracker = useRef(createLatestRequestTracker());
  const busyRef = useRef(false);

  const ownsJob = Boolean(job && (!job.createdBy || job.createdBy === user?.id));
  const reviewable = job?.status === "COMPLETED" || job?.status === "PARTIAL_SUCCESS";

  async function loadRows(jobId: string, status = rowStatus, page = rowPage) {
    const reqId = rowsTracker.current.begin();
    const res = await fetchImportJobRows(jobId, {
      status,
      page: page - 1,
      size: 50,
    });
    if (!rowsTracker.current.isCurrent(reqId)) return;
    if (!res.success) return setError(res.error.message);
    setRows(res.data.items);
    setRowPages(Math.max(1, res.data.totalPages));
    setRowPage(page);
  }

  function showJob(next: ImportJobView) {
    setJob(next);
    window.history.replaceState(null, "", `?job=${next.id}`);
  }

  async function openJob(jobId: string) {
    setBusy(true);
    setError(null);
    setConfirmResult(null);
    setReviewMessage(null);
    const res = await fetchImportJob(jobId);
    if (!res.success) {
      setBusy(false);
      return setError(res.error.message);
    }
    showJob(res.data);
    setRowStatus("ALL");
    await loadRows(jobId, "ALL", 1);
    setBusy(false);
  }

  useEffect(() => {
    if (!isContentAdmin) return;
    const requested = new URLSearchParams(window.location.search).get("job");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- khôi phục lượt import từ URL
    if (requested && isUuid(requested)) void openJob(requested);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đọc URL một lần sau khi có quyền
  }, [isContentAdmin]);

  if (!isContentAdmin) {
    const backHref = isSystemAdmin ? "/admin/users" : "/learn";
    const backLabel = isSystemAdmin ? "Về Quản trị người dùng" : "Về trang học";
    return (
      <div className="glass-card admin-denied-card">
        <span className="admin-kicker">403 / QUYỀN BIÊN SOẠN</span>
        <h1 className="admin-title">Cần vai trò CONTENT_ADMIN</h1>
        <p className="admin-description">
          Tính năng Import hàng loạt chỉ dành cho tài khoản có quyền CONTENT_ADMIN theo cấu hình backend.
        </p>
        <div className="admin-actions-row">
          <Link href={backHref} className="btn-primary">
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  async function handleCreateJob(input: {
    file: File | Blob;
    filename: string;
    module: "VOCABULARY" | "QUESTION_BANK";
    namespace: string;
    sourceId?: string;
    defaultTopicId?: string;
  }): Promise<boolean> {
    setBusy(true);
    setError(null);
    setConfirmResult(null);
    setReviewMessage(null);
    const res = await createImportJob({
      ...input,
      requestId: crypto.randomUUID(),
    });
    if (!res.success) {
      setBusy(false);
      setError(res.error.message);
      return false;
    }
    showJob(res.data);
    setRowStatus("ALL");
    await loadRows(res.data.id, "ALL", 1);
    setBusy(false);
    return true;
  }

  async function refreshJobInternal(jobId: string) {
    const res = await fetchImportJob(jobId);
    if (res.success) {
      setJob(res.data);
      await loadRows(res.data.id);
    } else setError(res.error.message);
  }

  async function refreshJob() {
    if (!job || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await refreshJobInternal(job.id);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function handleConfirm() {
    if (!job || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await confirmImportJob(job.id);
      if (res.success) {
        setConfirmResult(res.data);
        await refreshJobInternal(job.id);
      } else {
        setError(
          res.error.status === 409
            ? "Lượt import đang được xử lý, thử lại sau."
            : res.error.message,
        );
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function handleReview(action: ImportReviewAction) {
    if (!job || busy) return;
    setBusy(true);
    setError(null);
    setReviewMessage(null);
    const result = await reviewImportJob(job.id, action);
    if (!result.success) {
      setError(result.error.message);
    } else if (!result.data.success) {
      setError(result.data.issues.map((issue) => `${issue.code} — ${issue.message}`).join(" "));
    } else {
      const { processed } = result.data;
      const [done, empty] = REVIEW_MESSAGES[action];
      setReviewMessage(processed > 0 ? `${done} ${processed} nội dung trong đợt.` : empty);
      await loadRows(job.id);
    }
    setBusy(false);
  }

  const authorName = user?.displayName || user?.email || "Biên tập viên";

  return (
    <div>
      <Link href="/admin/content" className="admin-back-link">
        ← Về Quản trị nội dung
      </Link>
      <div className="admin-heading">
        <span className="admin-kicker">NHẬP HỌC LIỆU &amp; ĐỀ LUYỆN</span>
        <h1 className="admin-title">
          Nhập dữ liệu <em>Ngữ pháp, TOEIC &amp; Từ vựng</em>
        </h1>
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <ImportPrepPanel busy={busy} onCreateJob={handleCreateJob} />

      {job && (
        <section className="glass-card admin-form admin-section-gap" aria-busy={busy}>
          <div className="admin-pagination">
            <div>
              <span className="admin-kicker">BƯỚC 2 &amp; 3 · KIỂM TRA, TẠO NHÁP &amp; DUYỆT ĐỢT</span>
              <h2>{job.originalFilename}</h2>
              <strong>Mã đợt </strong>
              <code className="admin-code">{job.id}</code> ·{" "}
              <span className="admin-badge">{job.status}</span>
            </div>
            <div className="admin-tabs">
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={busy}
                onClick={() => void refreshJob()}
              >
                Làm mới
              </button>
              {ownsJob && !reviewable && (
                <button
                  type="button"
                  className="btn-lime btn-sm"
                  disabled={busy || !canConfirmImport(job.status)}
                  onClick={() => void handleConfirm()}
                >
                  Xác nhận tạo bản nháp
                </button>
              )}
              {reviewable && (
                <ImportReviewActions
                  key={job.id}
                  busy={busy}
                  canSubmit={ownsJob || isSystemAdmin}
                  canApprove={!ownsJob || isSystemAdmin}
                  statusCounts={summarizeRevisionStatuses(rows)}
                  onAction={(action) => void handleReview(action)}
                />
              )}
            </div>
          </div>

          <p className="admin-modal-note">
            Tổng dòng: <strong>{job.totalRows}</strong>
            {job.status === "READY" && (
              <>
                {" "}· Hợp lệ: <strong>{job.totalRows - job.failedRows}</strong> · Lỗi:{" "}
                <strong>{job.failedRows}</strong>
              </>
            )}
            {["COMPLETED", "PARTIAL_SUCCESS", "FAILED"].includes(job.status) && (
              <>
                {" "}· Thành công: <strong>{job.successRows}</strong> · Lỗi:{" "}
                <strong>{job.failedRows}</strong> · Bỏ qua: <strong>{job.skippedRows}</strong>
              </>
            )}
          </p>

          {job.status === "FAILED" && (
            <p role="alert" className="admin-alert">
              {failureText(job.failureCode)}
            </p>
          )}
          {confirmResult && (
            <p role="status" className="admin-notice">
              Đã tạo bản nháp trong hệ thống. Kiểm tra cảnh báo (nếu có) và sửa trực tiếp từng mục trước khi gửi duyệt/xuất bản.
            </p>
          )}
          {reviewMessage && (
            <p role="status" className="admin-notice">
              {reviewMessage}
            </p>
          )}
          {reviewable && (
            <p className="admin-modal-note">
              Thao tác duyệt/xuất bản áp dụng cho các câu hỏi &amp; nhóm trong đợt. Nếu tệp có mục bộ đề (set), hãy kiểm tra và xuất bản bộ đề tại màn Quản trị nội dung.
              {ownsJob && !isSystemAdmin && " Lưu ý: cần quản trị viên khác duyệt bước Approve."}
            </p>
          )}

          {ownsJob && (
            <div>
              <select
                className="admin-select"
                aria-label="Lọc trạng thái dòng"
                value={rowStatus}
                disabled={busy}
                onChange={(e) => {
                  setRowStatus(e.target.value);
                  void loadRows(job.id, e.target.value, 1);
                }}
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="VALID">Hợp lệ</option>
                <option value="INVALID">Lỗi</option>
                <option value="SUCCESS">Đã tạo nháp</option>
                <option value="FAILED">Tạo nháp lỗi</option>
                <option value="SKIPPED">Bỏ qua</option>
              </select>
            </div>
          )}

          <ImportRowsTable
            key={job.id}
            rows={rows}
            onInspectItem={
              reviewable
                ? (item, row) => setEditingItem(toImportModalItem(item, row, job, authorName))
                : undefined
            }
          />

          {rowPages > 1 && (
            <Pagination
              className="admin-pagination"
              label="Phân trang dòng import"
              page={rowPage}
              totalPages={rowPages}
              busy={busy}
              onChange={(page) => void loadRows(job.id, rowStatus, page)}
            />
          )}
        </section>
      )}

      <ImportHistory
        version={job ? `${job.id}:${job.status}` : ""}
        busy={busy}
        onOpen={(jobId) => void openJob(jobId)}
      />

      {editingItem && (
        <ContentPreviewModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onReload={() => {
            if (job) void refreshJob();
          }}
        />
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useAuthSession } from "@/features/auth";
import { ContentPreviewModal } from "../content/components/preview/content-preview-modal";
import type { ContentItem } from "../content/model/content.model";
import { ImportHistory } from "./components/import-history";
import { ImportPrepPanel } from "./components/import-prep-panel";
import { ImportReviewActions } from "./components/import-review-actions";
import { ImportRowsTable } from "./components/import-rows-table";
import {
  summarizeRevisionStatuses,
  toImportModalItem,
} from "./import-ui-helpers";
import { canConfirmImport } from "./import.model";
import { useImportJob } from "./hooks/use-import-job";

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
  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);

  const {
    busy,
    error,
    job,
    rows,
    rowStatus,
    setRowStatus,
    rowPage,
    rowPages,
    confirmResult,
    reviewMessage,
    loadRows,
    openJob,
    handleCreateJob,
    refreshJob,
    handleConfirm,
    handleReview,
  } = useImportJob(isContentAdmin);

  if (!isContentAdmin) {
    const backHref = isSystemAdmin ? "/admin/users" : "/learn";
    const backLabel = isSystemAdmin ? "Về Quản trị người dùng" : "Về trang học";
    return (
      <div className="glass-card rounded-card-lg p-6">
        <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
          403 / QUYỀN BIÊN SOẠN
        </span>
        <h1 className="font-display text-ink mt-1 text-2xl font-extrabold">
          Cần vai trò CONTENT_ADMIN
        </h1>
        <p className="text-text-muted mt-1.5 text-sm">
          Tính năng Import hàng loạt chỉ dành cho tài khoản có quyền
          CONTENT_ADMIN theo cấu hình backend.
        </p>
        <div className="mt-4">
          <Link
            href={backHref}
            className={buttonVariants({ variant: "primary" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  const ownsJob = Boolean(
    job && (!job.createdBy || job.createdBy === user?.id)
  );
  const reviewable =
    job?.status === "COMPLETED" || job?.status === "PARTIAL_SUCCESS";
  const authorName = user?.displayName || user?.email || "Biên tập viên";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/content"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "mb-3",
          })}
        >
          ← Về Quản trị nội dung
        </Link>
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            NHẬP HỌC LIỆU &amp; ĐỀ LUYỆN
          </span>
          <h1 className="font-display text-ink mt-1 text-3xl font-extrabold tracking-tight">
            Nhập dữ liệu{" "}
            <em className="text-indigo italic">
              Ngữ pháp, TOEIC &amp; Từ vựng
            </em>
          </h1>
        </div>
      </div>

      {error && <ErrorState variant="inline" message={error} />}

      <ImportPrepPanel busy={busy} onCreateJob={handleCreateJob} />

      {job && (
        <section
          className="glass-card rounded-card-lg min-w-0 space-y-4 overflow-hidden p-6"
          aria-busy={busy}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
                BƯỚC 2 &amp; 3 · KIỂM TRA, TẠO NHÁP &amp; DUYỆT ĐỢT
              </span>
              <h2 className="font-display text-ink text-xl font-extrabold">
                {job.originalFilename}
              </h2>
              <div className="text-text-muted flex flex-wrap items-center gap-2 text-xs">
                <strong>Mã đợt</strong>
                <code className="bg-lavender/40 text-indigo-deep rounded px-1.5 py-0.5 font-mono break-all">
                  {job.id}
                </code>
                <Badge variant="neutral">{job.status}</Badge>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => void refreshJob()}
              >
                Làm mới
              </Button>
              {ownsJob && !reviewable && (
                <Button
                  variant="lime"
                  size="sm"
                  disabled={busy || !canConfirmImport(job.status)}
                  onClick={() => void handleConfirm()}
                >
                  Xác nhận tạo bản nháp
                </Button>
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

          <p className="text-text-muted text-sm">
            Tổng dòng: <strong className="text-ink">{job.totalRows}</strong>
            {job.status === "READY" && (
              <>
                {" "}
                · Hợp lệ:{" "}
                <strong className="text-ink">
                  {job.totalRows - job.failedRows}
                </strong>{" "}
                · Lỗi:{" "}
                <strong className="text-danger-ink">{job.failedRows}</strong>
              </>
            )}
            {["COMPLETED", "PARTIAL_SUCCESS", "FAILED"].includes(
              job.status
            ) && (
              <>
                {" "}
                · Thành công:{" "}
                <strong className="text-success-ink">
                  {job.successRows}
                </strong>{" "}
                · Lỗi:{" "}
                <strong className="text-danger-ink">{job.failedRows}</strong> ·
                Bỏ qua: <strong className="text-ink">{job.skippedRows}</strong>
              </>
            )}
          </p>

          {job.status === "FAILED" && (
            <ErrorState
              variant="inline"
              message={failureText(job.failureCode)}
            />
          )}
          {confirmResult && (
            <p
              role="status"
              className="rounded-card-sm border-mint bg-mint/55 text-success-ink border px-4 py-2.5 text-sm font-semibold"
            >
              Đã tạo bản nháp trong hệ thống. Kiểm tra cảnh báo (nếu có) và sửa
              trực tiếp từng mục trước khi gửi duyệt/xuất bản.
            </p>
          )}
          {reviewMessage && (
            <p
              role="status"
              className="rounded-card-sm border-mint bg-mint/55 text-success-ink border px-4 py-2.5 text-sm font-semibold"
            >
              {reviewMessage}
            </p>
          )}
          {reviewable && (
            <p className="text-text-muted text-xs">
              Thao tác duyệt/xuất bản áp dụng cho các câu hỏi &amp; nhóm trong
              đợt. Nếu tệp có mục bộ đề (set), hãy kiểm tra và xuất bản bộ đề
              tại màn Quản trị nội dung.
              {ownsJob &&
                !isSystemAdmin &&
                " Lưu ý: cần quản trị viên khác duyệt bước Approve."}
            </p>
          )}

          {ownsJob && (
            <div>
              <select
                className="rounded-pill border-border-subtle text-ink focus:border-indigo h-11 w-full max-w-full min-w-0 border bg-white px-4 text-sm font-semibold focus:outline-none sm:w-auto"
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
                ? (item, row) =>
                    setEditingItem(
                      toImportModalItem(item, row, job, authorName)
                    )
                : undefined
            }
          />

          {rowPages > 1 && (
            <Pagination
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

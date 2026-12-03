"use client";

import { useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { useAuthSession } from "@/features/auth";
import {
  canConfirmImport,
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
  rowErrors,
  type ConfirmImportJobResult,
  type ImportJobRowView,
  type ImportJobView,
} from "../lib/admin-import-client";

const MAX_BYTES = 5 * 1024 * 1024;

function failureText(code: string | null): string {
  if (code === "ALL_ROWS_INVALID")
    return "Không có dòng nào hợp lệ. Sửa tệp rồi tải lên lại.";
  return `Lượt import thất bại${code ? ` (${code})` : ""}.`;
}

export function AdminImport() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const [moduleType, setModuleType] = useState<"VOCABULARY" | "QUESTION_BANK">(
    "VOCABULARY"
  );
  const [namespace, setNamespace] = useState("default");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<ImportJobView | null>(null);
  const [rows, setRows] = useState<ImportJobRowView[]>([]);
  const [rowStatus, setRowStatus] = useState("ALL");
  const [confirmResult, setConfirmResult] =
    useState<ConfirmImportJobResult | null>(null);

  if (!isContentAdmin) {
    return (
      <div className="glass-card admin-denied-card">
        <span className="admin-kicker">403 / QUYỀN BIÊN SOẠN</span>
        <h1 className="admin-title">Cần vai trò CONTENT_ADMIN</h1>
        <p className="admin-description">
          Tính năng Import hàng loạt chỉ dành cho tài khoản có quyền
          CONTENT_ADMIN theo cấu hình backend.
        </p>
      </div>
    );
  }

  async function loadRows(jobId: string, status = rowStatus) {
    const res = await fetchImportJobRows(jobId, { status, page: 0, size: 50 });
    if (res.success) setRows(res.data.items);
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmResult(null);
    if (!file) return setError("Vui lòng chọn tệp CSV hoặc JSON.");
    if (file.size > MAX_BYTES)
      return setError("Kích thước tệp vượt quá giới hạn 5 MiB.");
    setBusy(true);
    const res = await createImportJob({
      file,
      filename: file.name,
      module: moduleType,
      requestId: crypto.randomUUID(),
      namespace,
    });
    setBusy(false);
    if (!res.success) return setError(res.error.message);
    setJob(res.data);
    await loadRows(res.data.id, "ALL");
  }

  async function refreshJob() {
    if (!job) return;
    setBusy(true);
    setError(null);
    const res = await fetchImportJob(job.id);
    setBusy(false);
    if (res.success) {
      setJob(res.data);
      await loadRows(res.data.id);
    } else setError(res.error.message);
  }

  async function handleConfirm() {
    if (!job) return;
    setBusy(true);
    setError(null);
    const res = await confirmImportJob(job.id);
    setBusy(false);
    if (res.success) {
      setConfirmResult(res.data);
      await refreshJob();
    } else
      setError(
        res.error.status === 409
          ? "Lượt import đang được xử lý, thử lại sau."
          : res.error.message
      );
  }

  return (
    <div>
      <div className="admin-heading">
        <span className="admin-kicker">IMPORT HÀNG LOẠT</span>
        <h1 className="admin-title">
          Nhập dữ liệu <em>Từ vựng & Ngân hàng câu hỏi</em>
        </h1>
        <p className="admin-description">
          Tải lên tệp CSV từ vựng hoặc JSON ngân hàng câu hỏi (tối đa 5 MiB),
          kiểm tra từng dòng trước khi xác nhận ghi vào hệ thống.
        </p>
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <form onSubmit={handleUpload} className="glass-card admin-form">
        <div className="admin-form-grid">
          <div>
            <label className="field-label">Phân hệ import</label>
            <select
              className="admin-select"
              value={moduleType}
              onChange={(e) =>
                setModuleType(
                  e.target.value as "VOCABULARY" | "QUESTION_BANK"
                )
              }
            >
              <option value="VOCABULARY">Từ vựng (CSV)</option>
              <option value="QUESTION_BANK">Ngân hàng câu hỏi (JSON)</option>
            </select>
          </div>
          <div>
            <label className="field-label">Namespace</label>
            <input
              className="field-input"
              value={namespace}
              onChange={(e) => setNamespace(e.target.value)}
              placeholder="default"
            />
          </div>
        </div>
        <div>
          <label className="field-label">Tệp dữ liệu (≤ 5 MiB) *</label>
          <input
            type="file"
            accept={moduleType === "VOCABULARY" ? ".csv,text/csv" : ".json,application/json"}
            className="field-input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <div className="admin-form-actions">
          <button type="submit" disabled={busy} className="btn-lime btn-sm">
            <Upload size={14} aria-hidden="true" />{" "}
            {busy ? "Đang tải lên..." : "Tạo lượt Import"}
          </button>
        </div>
      </form>

      {job && (
        <section className="glass-card admin-form" style={{ marginTop: 20 }}>
          <div className="admin-pagination">
            <div>
              <strong>Mã Job: </strong>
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
              <button
                type="button"
                className="btn-lime btn-sm"
                disabled={busy || !canConfirmImport(job.status)}
                onClick={() => void handleConfirm()}
              >
                Xác nhận Import
              </button>
            </div>
          </div>
          <p className="admin-modal-note">
            Tổng dòng: <strong>{job.totalRows}</strong>
            {job.status === "READY" && (
              <>
                {" "}· Hợp lệ:{" "}
                <strong>{job.totalRows - job.failedRows}</strong> · Lỗi:{" "}
                <strong>{job.failedRows}</strong>
              </>
            )}
            {["COMPLETED", "PARTIAL_SUCCESS", "FAILED"].includes(job.status) && (
              <>
                {" "}· Thành công: <strong>{job.successRows}</strong> · Lỗi:{" "}
                <strong>{job.failedRows}</strong> · Bỏ qua:{" "}
                <strong>{job.skippedRows}</strong>
              </>
            )}
          </p>
          {job.status === "FAILED" && (
            <p role="alert" className="admin-alert">
              {failureText(job.failureCode)}
            </p>
          )}
          {confirmResult && (
            <p role="status" className="admin-card-note">
              Đã xác nhận job ({confirmResult.status ?? "OK"}).
            </p>
          )}
          <div>
            <select
              className="admin-select"
              aria-label="Lọc trạng thái dòng"
              value={rowStatus}
              onChange={(e) => {
                setRowStatus(e.target.value);
                void loadRows(job.id, e.target.value);
              }}
            >
              <option value="ALL">Tất cả dòng</option>
              <option value="VALID">Hợp lệ (VALID)</option>
              <option value="INVALID">Lỗi (INVALID)</option>
              <option value="SUCCESS">Thành công (SUCCESS)</option>
              <option value="FAILED">Thất bại (FAILED)</option>
              <option value="SKIPPED">Bỏ qua (SKIPPED)</option>
            </select>
          </div>
          {rows.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Dòng</th>
                    <th>Khóa ngoài</th>
                    <th>Trạng thái</th>
                    <th>Chi tiết lỗi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td>{r.rowNumber}</td>
                      <td className="admin-code">{r.externalKey ?? "—"}</td>
                      <td>
                        <span className="admin-badge">{r.status}</span>
                      </td>
                      <td className="cell-sub">
                        {rowErrors(r.errors)
                          .map((e) => `${e.field}: ${e.message}`)
                          .join("; ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

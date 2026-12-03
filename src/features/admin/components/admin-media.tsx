"use client";

import { useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { useAuthSession } from "@/features/auth";
import {
  archiveMediaAsset,
  completeMediaUpload,
  fetchMediaAsset,
  fetchMediaUploadStatus,
  mediaFileProblem,
  reserveMediaUpload,
  stageMediaBytes,
  type MediaAssetView,
  type UploadStatusView,
} from "../lib/admin-media-client";

export function AdminMedia() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<UploadStatusView | null>(
    null
  );
  const [lookupId, setLookupId] = useState("");
  const [asset, setAsset] = useState<MediaAssetView | null>(null);

  if (!isContentAdmin) {
    return (
      <div className="glass-card admin-denied-card">
        <span className="admin-kicker">403 / QUYỀN BIÊN SOẠN</span>
        <h1 className="admin-title">Cần vai trò CONTENT_ADMIN</h1>
        <p className="admin-description">
          Tính năng Quản lý Media chỉ dành cho tài khoản có quyền CONTENT_ADMIN
          theo cấu hình backend.
        </p>
      </div>
    );
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) return setError("Vui lòng chọn tệp ảnh hoặc âm thanh.");
    const problem = mediaFileProblem(file);
    if (problem) return setError(problem);
    const mime = file.type;
    setBusy(true);
    setStep("1/3 Khởi tạo yêu cầu upload...");
    const res1 = await reserveMediaUpload({
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: mime,
    });
    if (!res1.success) {
      setBusy(false);
      setStep(null);
      return setError(res1.error.message);
    }
    const reqId = res1.data.uploadRequestId;
    setStep("2/3 Đang đẩy dữ liệu tệp...");
    const res2 = await stageMediaBytes(reqId, file, mime);
    if (!res2.success) {
      setBusy(false);
      setStep(null);
      return setError(res2.error.message);
    }
    setStep("3/3 Đang hoàn tất & kiểm duyệt...");
    const res3 = await completeMediaUpload(reqId, true);
    setBusy(false);
    setStep(null);
    if (!res3.success) return setError(res3.error.message);
    // Phản hồi complete không có failureCode; trạng thái đầy đủ lấy từ endpoint status.
    const st = await fetchMediaUploadStatus(reqId);
    if (st.success) setUploadStatus(st.data);
    else setError(st.error.message);
    if (res3.data.mediaId) {
      setLookupId(res3.data.mediaId);
      const aRes = await fetchMediaAsset(res3.data.mediaId);
      if (aRes.success) setAsset(aRes.data);
    }
  }

  async function refreshUpload() {
    if (!uploadStatus) return;
    setBusy(true);
    const res = await fetchMediaUploadStatus(uploadStatus.uploadRequestId);
    setBusy(false);
    if (res.success) setUploadStatus(res.data);
    else setError(res.error.message);
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetchMediaAsset(lookupId.trim());
    setBusy(false);
    if (res.success) setAsset(res.data);
    else setError(res.error.message);
  }

  async function handleArchive() {
    if (!asset) return;
    setBusy(true);
    setError(null);
    const res = await archiveMediaAsset(asset.id);
    setBusy(false);
    if (res.success) setAsset(res.data);
    else setError(res.error.message);
  }

  return (
    <div>
      <div className="admin-heading">
        <span className="admin-kicker">THƯ VIỆN MEDIA</span>
        <h1 className="admin-title">
          Tải lên & quản lý <em>Ảnh & Âm thanh</em>
        </h1>
        <p className="admin-description">
          Quy trình 3 bước an toàn (khởi tạo → đẩy byte → kiểm duyệt) để lấy
          Media UUID gắn vào câu hỏi TOEIC.
        </p>
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <form onSubmit={handleUpload} className="glass-card admin-form">
        <div>
          <label className="field-label">Chọn tệp Media (Ảnh / Audio) *</label>
          <input
            type="file"
            accept="image/*,audio/*"
            className="field-input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        {step && (
          <p role="status" className="admin-card-note">
            {step}
          </p>
        )}
        <div className="admin-form-actions">
          <button type="submit" disabled={busy} className="btn-lime btn-sm">
            <Upload size={14} aria-hidden="true" />{" "}
            {busy ? "Đang xử lý..." : "Tải lên Media"}
          </button>
        </div>
      </form>

      {uploadStatus && (
        <section className="glass-card admin-form" style={{ marginTop: 20 }}>
          <div className="admin-pagination">
            <div>
              <strong>Upload ID:</strong>{" "}
              <code className="admin-code">{uploadStatus.uploadRequestId}</code>{" "}
              · <span className="admin-badge">{uploadStatus.status}</span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              disabled={busy}
              onClick={() => void refreshUpload()}
            >
              Kiểm tra trạng thái
            </button>
          </div>
          {uploadStatus.mediaId && (
            <p className="admin-modal-note">
              Media Asset ID:{" "}
              <code className="admin-code">{uploadStatus.mediaId}</code>
            </p>
          )}
          {uploadStatus.failureCode && (
            <p role="alert" className="admin-alert">
              Upload thất bại (mã {uploadStatus.failureCode}).
            </p>
          )}
        </section>
      )}

      <form
        onSubmit={handleLookup}
        className="glass-card admin-form"
        style={{ marginTop: 20 }}
      >
        <label className="field-label">Tra cứu Media Asset theo UUID</label>
        <div className="admin-tabs">
          <input
            className="field-input"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Nhập Media Asset UUID..."
          />
          <button type="submit" disabled={busy} className="btn-primary btn-sm">
            Tra cứu
          </button>
        </div>
        {asset && (
          <div className="admin-preview-meta">
            <p>
              <strong>{asset.originalFilename ?? asset.id}</strong> ·{" "}
              <span className="admin-badge">{asset.status}</span>
            </p>
            <p className="admin-modal-note">
              Loại: {asset.mediaType ?? "—"} · MIME: {asset.mimeType ?? "—"} ·
              Dung lượng: {asset.fileSizeBytes ?? 0} bytes
            </p>
            {asset.status !== "ARCHIVED" && (
              <button
                type="button"
                className="btn-danger-soft btn-sm"
                disabled={busy}
                onClick={() => void handleArchive()}
              >
                Lưu trữ Media (Archive)
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}

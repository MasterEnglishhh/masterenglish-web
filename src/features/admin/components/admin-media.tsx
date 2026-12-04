"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Pagination } from "@/components/pagination";
import { useAuthSession } from "@/features/auth";
import type { PageResponse } from "@/lib/http";
import {
  archiveMediaAsset,
  completeMediaUpload,
  fetchMediaAsset,
  fetchMediaAssets,
  fetchMediaUploadStatus,
  mediaFileProblem,
  reserveMediaUpload,
  stageMediaBytes,
  type MediaAssetView,
  type UploadStatusView,
} from "../lib/admin-media-client";
import { MediaCard } from "./media-card";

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
  // Lưu id đang chờ xác nhận: đổi sang asset khác thì phải xác nhận lại.
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [library, setLibrary] = useState<PageResponse<MediaAssetView> | null>(
    null
  );
  const [libraryError, setLibraryError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    const res = await fetchMediaAssets(page - 1);
    if (res.success) {
      setLibrary(res.data);
      setLibraryError(null);
    } else setLibraryError(res.error.message);
  }, [page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải thư viện khi đổi trang
    if (isContentAdmin) void loadLibrary();
  }, [isContentAdmin, loadLibrary]);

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
    await loadLibrary();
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

  async function handleArchive(target: MediaAssetView) {
    if (confirmArchiveId !== target.id) return setConfirmArchiveId(target.id);
    setConfirmArchiveId(null);
    setBusy(true);
    setError(null);
    const res = await archiveMediaAsset(target.id);
    setBusy(false);
    if (!res.success) return setError(res.error.message);
    if (asset?.id === target.id) setAsset(res.data);
    await loadLibrary();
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

      <section
        className="glass-card admin-card admin-section-gap"
        aria-labelledby="media-library"
      >
        <div className="admin-card-head">
          <h2 id="media-library">Tệp của bạn</h2>
        </div>
        {libraryError && (
          <ErrorState
            variant="inline"
            message={libraryError}
            onRetry={loadLibrary}
          />
        )}
        {!library && !libraryError && <p role="status">Đang tải thư viện...</p>}
        {library?.items.length === 0 && (
          <EmptyState className="admin-empty" title="Chưa có tệp nào" />
        )}
        <div className="admin-media-grid">
          {library?.items.map((item) => (
            <MediaCard
              key={item.id}
              asset={item}
              busy={busy}
              confirming={confirmArchiveId === item.id}
              onArchive={(target) => void handleArchive(target)}
            />
          ))}
        </div>
        <Pagination
          className="admin-pagination"
          label="Phân trang thư viện media"
          page={page}
          totalPages={library?.totalPages ?? 1}
          onChange={setPage}
        />
      </section>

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
          <MediaCard
            asset={asset}
            busy={busy}
            confirming={confirmArchiveId === asset.id}
            onArchive={(target) => void handleArchive(target)}
          />
        )}
      </form>
    </div>
  );
}

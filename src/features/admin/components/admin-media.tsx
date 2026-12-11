"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Upload } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";
import { useAuthSession } from "@/features/auth";
import type { PageResponse } from "@/lib/http/http";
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
  const [files, setFiles] = useState<File[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const libraryReqIdRef = useRef(0);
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
  const busyRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- xóa bộ lọc ngay khi ô tìm kiếm rỗng
      setDebouncedSearch("");
      return;
    }
    const timer = setTimeout(() => setDebouncedSearch(trimmed), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadLibrary = useCallback(async () => {
    const reqId = ++libraryReqIdRef.current;
    const res = await fetchMediaAssets(page - 1, 12, {
      mediaType: typeFilter,
      search: debouncedSearch,
    });
    if (reqId !== libraryReqIdRef.current) return;
    if (res.success) {
      const lastPage = Math.max(1, res.data.totalPages);
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setLibrary(res.data);
      setLibraryError(null);
    } else setLibraryError(res.error.message);
  }, [page, typeFilter, debouncedSearch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải thư viện khi đổi trang
    if (isContentAdmin) void loadLibrary();
  }, [isContentAdmin, loadLibrary]);

  if (!isContentAdmin) {
    const backHref = user?.roles?.includes("SYSTEM_ADMIN") ? "/admin/users" : "/learn";
    const backLabel = user?.roles?.includes("SYSTEM_ADMIN") ? "Về Quản trị người dùng" : "Về trang học";
    return (
      <div className="glass-card admin-denied-card">
        <span className="admin-kicker">403 / QUYỀN BIÊN SOẠN</span>
        <h1 className="admin-title">Cần vai trò CONTENT_ADMIN</h1>
        <p className="admin-description">
          Tính năng Quản lý Media chỉ dành cho tài khoản có quyền CONTENT_ADMIN
          theo cấu hình backend.
        </p>
        <div className="admin-actions-row">
          <Link href={backHref} className="btn-primary">
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  /** Tải một tệp qua ba bước; trả lỗi hoặc null khi xong. */
  async function uploadOne(file: File, prefix: string): Promise<string | null> {
    const problem = mediaFileProblem(file);
    if (problem) return problem;
    setStep(`${prefix}1/3 Khởi tạo yêu cầu upload...`);
    const res1 = await reserveMediaUpload({
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
    });
    if (!res1.success) return res1.error.message;
    const reqId = res1.data.uploadRequestId;
    setStep(`${prefix}2/3 Đang đẩy dữ liệu tệp...`);
    const res2 = await stageMediaBytes(reqId, file, file.type);
    if (!res2.success) return res2.error.message;
    setStep(`${prefix}3/3 Đang hoàn tất & kiểm duyệt...`);
    const res3 = await completeMediaUpload(reqId, true);
    if (!res3.success) return res3.error.message;
    // Phản hồi complete không có failureCode; trạng thái đầy đủ lấy từ endpoint status.
    const st = await fetchMediaUploadStatus(reqId);
    if (!st.success) return st.error.message;
    setUploadStatus(st.data);
    if (res3.data.mediaId) {
      setLookupId(res3.data.mediaId);
      const aRes = await fetchMediaAsset(res3.data.mediaId);
      if (aRes.success) setAsset(aRes.data);
    }
    return st.data.failureCode ? `Mã lỗi ${st.data.failureCode}` : null;
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);
    if (files.length === 0) return setError("Vui lòng chọn tệp ảnh hoặc âm thanh.");
    busyRef.current = true;
    setBusy(true);
    const failures: string[] = [];
    try {
      // Tải lần lượt: một tệp lỗi không chặn các tệp còn lại.
      for (const [index, file] of files.entries()) {
        const prefix = files.length > 1 ? `Tệp ${index + 1}/${files.length} · ` : "";
        const failure = await uploadOne(file, prefix);
        if (failure) failures.push(files.length > 1 ? `${file.name}: ${failure}` : failure);
      }
      if (failures.length) {
        setError(failures.join(" · "));
      } else {
        setFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
      await loadLibrary();
    } finally {
      busyRef.current = false;
      setBusy(false);
      setStep(null);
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
      <Link href="/admin/content" className="admin-back-link">
        ← Về Quản trị nội dung
      </Link>
      <div className="admin-heading">
        <span className="admin-kicker">THƯ VIỆN MEDIA</span>
        <h1 className="admin-title">
          Tải lên & quản lý <em>Ảnh & Âm thanh</em>
        </h1>
        <p className="admin-description">
          Quy trình 3 bước an toàn để lấy Media UUID gắn vào câu hỏi TOEIC.
        </p>
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <form onSubmit={handleUpload} className="glass-card admin-form">
        <div>
          <label className="field-label">Chọn tệp Media *</label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,audio/*"
            className="field-input"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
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
          <h2 id="media-library">Thư viện học liệu</h2>
        </div>
        <div className="admin-form-grid">
          <input
            type="search"
            className="field-input"
            aria-label="Tìm theo tên file"
            placeholder="Tìm theo tên file..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="admin-select"
            aria-label="Lọc theo loại tệp"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả loại</option>
            <option value="IMAGE">Ảnh</option>
            <option value="AUDIO">Âm thanh</option>
          </select>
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

"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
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
} from "./media.api";

export function useAdminMedia(isContentAdmin: boolean) {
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
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [library, setLibrary] = useState<PageResponse<MediaAssetView> | null>(
    null
  );
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const busyRef = useRef(false);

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
    if (res.ok) {
      const lastPage = Math.max(1, res.data.totalPages);
      if (page > lastPage) {
        setPage(lastPage);
        return;
      }
      setLibrary(res.data);
      setLibraryError(null);
    } else {
      setLibraryError(res.error.message);
    }
  }, [page, typeFilter, debouncedSearch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải thư viện khi đổi trang
    if (isContentAdmin) void loadLibrary();
  }, [isContentAdmin, loadLibrary]);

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
    if (!res1.ok) return res1.error.message;
    const reqId = res1.data.uploadRequestId;
    setStep(`${prefix}2/3 Đang đẩy dữ liệu tệp...`);
    const res2 = await stageMediaBytes(reqId, file, file.type);
    if (!res2.ok) return res2.error.message;
    setStep(`${prefix}3/3 Đang hoàn tất & kiểm duyệt...`);
    const res3 = await completeMediaUpload(reqId, true);
    if (!res3.ok) return res3.error.message;
    const st = await fetchMediaUploadStatus(reqId);
    if (!st.ok) return st.error.message;
    setUploadStatus(st.data);
    if (res3.data.mediaId) {
      setLookupId(res3.data.mediaId);
      const aRes = await fetchMediaAsset(res3.data.mediaId);
      if (aRes.ok) setAsset(aRes.data);
    }
    return st.data.failureCode ? `Mã lỗi ${st.data.failureCode}` : null;
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (busyRef.current) return;
    setError(null);
    if (files.length === 0)
      return setError("Vui lòng chọn tệp ảnh hoặc âm thanh.");
    busyRef.current = true;
    setBusy(true);
    const failures: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        const prefix =
          files.length > 1 ? `Tệp ${index + 1}/${files.length} · ` : "";
        const failure = await uploadOne(file, prefix);
        if (failure) {
          failures.push(
            files.length > 1 ? `${file.name}: ${failure}` : failure
          );
        }
      }
      if (failures.length) {
        setError(failures.join(" · "));
      } else {
        setFiles([]);
      }
      await loadLibrary();
      return failures.length === 0;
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
    if (res.ok) setUploadStatus(res.data);
    else setError(res.error.message);
  }

  async function handleLookup(e: FormEvent) {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetchMediaAsset(lookupId.trim());
    setBusy(false);
    if (res.ok) setAsset(res.data);
    else setError(res.error.message);
  }

  async function handleArchive(target: MediaAssetView) {
    if (confirmArchiveId !== target.id) return setConfirmArchiveId(target.id);
    setConfirmArchiveId(null);
    setBusy(true);
    setError(null);
    const res = await archiveMediaAsset(target.id);
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    if (asset?.id === target.id) setAsset(res.data);
    await loadLibrary();
  }

  return {
    typeFilter,
    setTypeFilter,
    search,
    setSearch,
    setFiles,
    busy,
    step,
    error,
    uploadStatus,
    lookupId,
    setLookupId,
    asset,
    confirmArchiveId,
    page,
    setPage,
    library,
    libraryError,
    loadLibrary,
    handleUpload,
    refreshUpload,
    handleLookup,
    handleArchive,
  };
}

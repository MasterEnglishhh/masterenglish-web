"use client";

import { useEffect, useRef, useState } from "react";
import { isUuid } from "@/lib/http/api-validation";
import { createLatestRequestTracker } from "@/lib/http/latest-request";
import {
  confirmImportJob,
  createImportJob,
  fetchImportJob,
  fetchImportJobRows,
  reviewImportJob,
} from "../import.api";
import type {
  ConfirmImportJobResult,
  ImportJobRowView,
  ImportJobView,
  ImportReviewAction,
} from "../import.model";

const REVIEW_MESSAGES: Record<ImportReviewAction, [string, string]> = {
  submit: ["Đã gửi duyệt", "Đợt này không còn bản nháp để gửi duyệt."],
  approve: ["Đã duyệt", "Đợt này không có nội dung nào đang chờ duyệt."],
  publish: ["Đã xuất bản", "Đợt này không còn nội dung cần xuất bản."],
};

export function useImportJob(isContentAdmin: boolean) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<ImportJobView | null>(null);
  const [rows, setRows] = useState<ImportJobRowView[]>([]);
  const [rowStatus, setRowStatus] = useState("ALL");
  const [rowPage, setRowPage] = useState(1);
  const [rowPages, setRowPages] = useState(1);
  const [confirmResult, setConfirmResult] =
    useState<ConfirmImportJobResult | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const rowsTracker = useRef(createLatestRequestTracker());
  const busyRef = useRef(false);

  async function loadRows(jobId: string, status = rowStatus, page = rowPage) {
    const reqId = rowsTracker.current.begin();
    const res = await fetchImportJobRows(jobId, {
      status,
      page: page - 1,
      size: 50,
    });
    if (!rowsTracker.current.isCurrent(reqId)) return;
    if (!res.ok) return setError(res.error.message);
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
    if (!res.ok) {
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
    if (!res.ok) {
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
    if (res.ok) {
      setJob(res.data);
      await loadRows(res.data.id);
    } else {
      setError(res.error.message);
    }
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
      if (res.ok) {
        setConfirmResult(res.data);
        await refreshJobInternal(job.id);
      } else {
        setError(
          res.error.status === 409
            ? "Lượt import đang được xử lý, thử lại sau."
            : res.error.message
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
    if (!result.ok) {
      setError(result.error.message);
    } else if (!result.data.success) {
      setError(
        result.data.issues
          .map((issue) => `${issue.code} — ${issue.message}`)
          .join(" ")
      );
    } else {
      const { processed } = result.data;
      const [done, empty] = REVIEW_MESSAGES[action];
      setReviewMessage(
        processed > 0 ? `${done} ${processed} nội dung trong đợt.` : empty
      );
      await loadRows(job.id);
    }
    setBusy(false);
  }

  return {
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
  };
}

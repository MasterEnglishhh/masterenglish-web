"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMistakes, mistakeRetryInput } from "../lib/mistake-client";
import { apiErrorMessage } from "@/lib/http/http";
import { useStartAttempt } from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";

const CATEGORY_LABELS: Record<string, string> = {
  TOEIC: "TOEIC",
  GRAMMAR: "Ngữ pháp",
  VOCABULARY: "Từ vựng",
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Cần ôn lại",
  RESOLVED: "Đã khắc phục",
  MASTERED: "Đã thành thạo",
};

export function MistakesView() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchMistakes({ category: category || undefined, page }, signal),
    [category, page]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  const { start, pending, failure } = useStartAttempt();
  const [retryError, setRetryError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const retryController = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      retryController.current?.abort();
    };
  }, [category]);

  async function retryMistakes() {
    if (!category || preparing || pending) return;
    retryController.current?.abort();
    const ctrl = new AbortController();
    retryController.current = ctrl;
    setPreparing(true);
    setRetryError(null);
    try {
      const res = await fetchMistakes({ category, size: 100 }, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (!res.ok) return setRetryError(apiErrorMessage(res));
      const input = mistakeRetryInput(res.data.items, category);
      if (!input)
        return setRetryError(
          "Không còn câu sai nào có thể luyện lại trong phân hệ này."
        );
      await start(input);
    } finally {
      if (retryController.current === ctrl) {
        retryController.current = null;
      }
      setPreparing(false);
    }
  }

  return (
    <>
      <div className="study-form">
        <label>
          Phân hệ
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(0);
            }}
          >
            <option value="">Tất cả</option>
            <option value="TOEIC">TOEIC</option>
            <option value="GRAMMAR">Ngữ pháp</option>
            <option value="VOCABULARY">Từ vựng</option>
          </select>
        </label>
      </div>
      <button
        type="button"
        className="btn-primary"
        disabled={!category || preparing || pending}
        onClick={() => void retryMistakes()}
      >
        {preparing || pending ? "Đang tạo lượt luyện..." : "Luyện lại các câu này"}
      </button>
      {(retryError || failure) && (
        <p role="alert">{retryError ?? failure}</p>
      )}
      {error && <ErrorState message={error} onRetry={reload} />}
      {isLoading && <p role="status">Đang tải sổ lỗi sai...</p>}
      {data && !isLoading && !error && (
        <>
          {data.items.length === 0 ? (
            <EmptyState title="Chưa có câu sai nào được ghi nhận">
              Khi bạn nộp bài luyện, các câu làm sai sẽ được lưu tại đây để ôn
              lại.
            </EmptyState>
          ) : (
            <ul className="study-list">
              {data.items.map((m) => (
                <li key={m.id} className="glass-card study-card">
                  <div>
                    <strong>
                      {CATEGORY_LABELS[m.category] ?? m.category}
                      {m.partNumber ? ` · Part ${m.partNumber}` : ""} · Sai{" "}
                      {m.wrongCount} lần
                    </strong>
                    <p>{m.prompt || `Câu #${m.displayNumber}`}</p>
                    <span>
                      Trạng thái: {STATUS_LABELS[m.status] ?? m.status}
                      {!m.canPractice && m.unavailableReason
                        ? ` · ${m.unavailableReason}`
                        : ""}
                    </span>
                  </div>
                  <Link
                    className="btn-ghost"
                    href={`/learn/results?attempt=${encodeURIComponent(m.sourceAttemptId)}`}
                  >
                    Xem bài gốc
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={(next) => setPage(next - 1)}
            summary={`${data.totalItems} câu lỗi`}
            label="Phân trang sổ lỗi sai"
          />
        </>
      )}
    </>
  );
}

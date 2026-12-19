"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useStartAttempt } from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchMistakes } from "../mistakes.api";
import { mistakeRetryInput } from "../mistakes.model";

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
      if (!res.ok) return setRetryError(res.error.message);
      const input = mistakeRetryInput(res.data.items, category);
      if (!input) {
        return setRetryError(
          "Không còn câu sai nào có thể luyện lại trong phân hệ này."
        );
      }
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
      <div className="my-5 flex flex-wrap items-end gap-4">
        <label className="text-ink grid max-w-xs min-w-0 flex-[1_1_180px] gap-2 font-bold">
          Phân hệ
          <select
            className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full min-w-0 border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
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
        <Button
          variant="primary"
          size="md"
          disabled={!category || preparing || pending}
          onClick={() => void retryMistakes()}
        >
          {preparing || pending
            ? "Đang tạo lượt luyện..."
            : "Luyện lại các câu này"}
        </Button>
      </div>

      {(retryError || failure) && (
        <p role="alert" className="text-danger my-2 text-sm font-bold">
          {retryError ?? failure}
        </p>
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
            <ul className="m-0 grid list-none gap-3 p-0">
              {data.items.map((m) => (
                <li key={m.id}>
                  <Card
                    variant="glass"
                    padding="none"
                    className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-5 py-5 break-words sm:px-6"
                  >
                    <div className="grid gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-ink">
                          {CATEGORY_LABELS[m.category] ?? m.category}
                          {m.partNumber ? ` · Part ${m.partNumber}` : ""} · Sai{" "}
                          {m.wrongCount} lần
                        </strong>
                        <Badge
                          variant={m.status === "OPEN" ? "warning" : "success"}
                          size="sm"
                        >
                          {STATUS_LABELS[m.status] ?? m.status}
                        </Badge>
                      </div>
                      <p className="text-text-muted m-0 leading-relaxed">
                        {m.prompt || `Câu #${m.displayNumber}`}
                      </p>
                      {!m.canPractice && m.unavailableReason && (
                        <span className="text-danger text-xs font-semibold">
                          {m.unavailableReason}
                        </span>
                      )}
                    </div>
                    <Link
                      className={buttonVariants({
                        variant: "ghost",
                        size: "md",
                      })}
                      href={`/learn/results?attempt=${encodeURIComponent(m.sourceAttemptId)}`}
                    >
                      Xem bài gốc
                    </Link>
                  </Card>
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

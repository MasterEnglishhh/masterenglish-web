"use client";

import Link from "next/link";
import { useCallback, useMemo, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/forms/input";
import { Pagination } from "@/components/ui/data-display/pagination";
import { fetchHistory, fetchPracticeSets } from "@/features/practice";
import { useApiResource } from "@/hooks/use-api-resource";
import { cn } from "@/lib/cn";
import {
  difficultyLabel,
  parseToeicCatalogQuery,
  partFilterChips,
} from "../toeic.model";
import { ToeicSetCard } from "./toeic-set-card";
import { ToeicSetDetail } from "./toeic-set-detail";

export function ToeicHome() {
  const params = useSearchParams();
  const selectedSetId = params.get("set");
  if (selectedSetId) {
    return <ToeicSetDetail setId={selectedSetId} />;
  }
  return <ToeicCatalogView />;
}

function ToeicCatalogView() {
  const params = useSearchParams();
  const router = useRouter();
  const { q, part, difficulty, page } = parseToeicCatalogQuery(params);

  const loadSets = useCallback(
    (signal: AbortSignal) =>
      fetchPracticeSets({ q, partNumber: part, difficulty, page }, signal),
    [q, part, difficulty, page]
  );
  const { data, error, isLoading, reload } = useApiResource(loadSets);

  const loadInProgress = useCallback(
    (signal: AbortSignal) =>
      fetchHistory(
        { category: "TOEIC", status: "IN_PROGRESS", page: 0 },
        signal
      ),
    []
  );
  const inProgressHistory = useApiResource(loadInProgress);

  const loadSubmitted = useCallback(
    (signal: AbortSignal) =>
      fetchHistory({ category: "TOEIC", status: "SUBMITTED", page: 0 }, signal),
    []
  );
  const submittedHistory = useApiResource(loadSubmitted);

  const statusBySetId = useMemo(() => {
    const map = new Map<
      string,
      { hasInProgress: boolean; hasSubmitted: boolean }
    >();
    for (const item of inProgressHistory.data?.items ?? []) {
      if (!item.sourceSetId) continue;
      map.set(item.sourceSetId, { hasInProgress: true, hasSubmitted: false });
    }
    for (const item of submittedHistory.data?.items ?? []) {
      if (!item.sourceSetId) continue;
      const prev = map.get(item.sourceSetId) ?? {
        hasInProgress: false,
        hasSubmitted: false,
      };
      prev.hasSubmitted = true;
      map.set(item.sourceSetId, prev);
    }
    return map;
  }, [inProgressHistory.data, submittedHistory.data]);

  const hasActiveFilter = Boolean(q || part || difficulty);

  function pushQuery(next: {
    q?: string;
    part?: string;
    difficulty?: string;
    page?: number;
  }) {
    const query = new URLSearchParams();
    if (next.q?.trim()) query.set("q", next.q.trim());
    if (next.part) query.set("part", next.part);
    if (next.difficulty) query.set("difficulty", next.difficulty);
    if (next.page && next.page > 0) query.set("page", String(next.page));
    router.push(`/learn/toeic${query.size ? `?${query}` : ""}`);
  }

  function applyForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    pushQuery({
      q: String(form.get("q") ?? ""),
      part,
      difficulty: String(form.get("difficulty") ?? ""),
    });
  }

  return (
    <main className="learning-content inner-page">
      <div className="page-heading">
        <span className="section-kicker">
          LUYỆN TOEIC / LISTENING & READING
        </span>
        <h1>
          Thư viện đề TOEIC. <em>Luyện từng Part hoặc thi thử Full Test.</em>
        </h1>
        <p>
          Chọn bộ đề để luyện tập tùy chọn Part và thời gian, hoặc làm bài thi
          thử chuẩn 120 phút rồi xem lại đáp án chi tiết sau khi nộp.
        </p>
      </div>

      <Card
        variant="glass"
        padding="none"
        className="mb-5 grid gap-4 p-4 sm:px-6 sm:py-5"
        aria-label="Tìm kiếm và lọc bộ đề TOEIC"
      >
        <form
          key={`${q}/${difficulty}`}
          className="flex flex-wrap items-end gap-3"
          onSubmit={applyForm}
        >
          <label className="text-ink grid min-w-0 flex-[2_1_240px] gap-1.5 text-[13px] font-extrabold">
            Tìm bộ đề
            <span className="relative flex items-center">
              <Search
                size={16}
                className="text-text-muted pointer-events-none absolute left-3.5"
                aria-hidden
              />
              <Input
                name="q"
                type="search"
                maxLength={100}
                defaultValue={q}
                placeholder="Nhập tên bộ đề hoặc từ khóa..."
                className="pl-10"
              />
            </span>
          </label>
          <label className="text-ink grid min-w-0 flex-[1_1_160px] gap-1.5 text-[13px] font-extrabold">
            Độ khó
            <select
              name="difficulty"
              defaultValue={difficulty}
              className="rounded-card-sm border-border-subtle text-ink min-h-[46px] w-full border-[1.5px] bg-white px-3.5 text-base font-semibold sm:text-sm"
              onChange={(e) =>
                pushQuery({ q, part, difficulty: e.target.value })
              }
            >
              <option value="">Tất cả mức độ</option>
              {Object.entries(difficultyLabel).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button variant="primary" size="md" type="submit">
            Tìm kiếm
          </Button>
          {hasActiveFilter && (
            <Link
              href="/learn/toeic"
              className={buttonVariants({ variant: "ghost", size: "md" })}
            >
              Xóa bộ lọc
            </Link>
          )}
        </form>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Lọc nhanh theo Part"
        >
          {partFilterChips.map((chip) => {
            const active = part === chip.value;
            return (
              <button
                key={chip.value || "all"}
                type="button"
                aria-pressed={active}
                className={cn(
                  "rounded-pill inline-flex min-h-9 cursor-pointer items-center border px-3.5 py-1.5 text-[13px] font-bold transition-[background-color,border-color,color,transform] duration-200 [@media(pointer:coarse)]:min-h-11",
                  active
                    ? "border-indigo bg-indigo text-white"
                    : "border-border-subtle text-ink hover:border-indigo bg-[var(--glass-bg-solid)] hover:-translate-y-px"
                )}
                onClick={() => pushQuery({ q, part: chip.value, difficulty })}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="my-4 flex flex-wrap gap-3">
        <Link
          href="/learn/results?category=TOEIC&status=IN_PROGRESS"
          className={buttonVariants({ variant: "ghost", size: "md" })}
        >
          Tiếp tục bài đang làm
        </Link>
        <Link
          href="/learn/results?category=TOEIC"
          className={buttonVariants({ variant: "ghost", size: "md" })}
        >
          Kết quả TOEIC
        </Link>
      </div>

      {(inProgressHistory.error || submittedHistory.error) && (
        <ErrorState
          variant="inline"
          message={`Không tải được trạng thái tiến độ TOEIC: ${inProgressHistory.error ?? submittedHistory.error}`}
          onRetry={() => {
            if (inProgressHistory.error) inProgressHistory.reload();
            if (submittedHistory.error) submittedHistory.reload();
          }}
        />
      )}

      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && isLoading && <p role="status">Đang tải bộ đề...</p>}

      {data && !error && (
        <>
          {data.items.length === 0 ? (
            <EmptyState
              title="Chưa có bộ đề phù hợp"
              action={
                hasActiveFilter ? (
                  <Link
                    href="/learn/toeic"
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                    })}
                  >
                    Xem tất cả bộ đề
                  </Link>
                ) : undefined
              }
            >
              Thử thay bộ lọc hoặc quay lại khi có nội dung mới.
            </EmptyState>
          ) : (
            <div
              className={cn(
                "my-5 mb-7 grid grid-cols-1 gap-5 transition-opacity duration-150 md:grid-cols-2 lg:grid-cols-3",
                isLoading && "pointer-events-none opacity-60"
              )}
              aria-busy={isLoading}
            >
              {data.items.map((item) => (
                <ToeicSetCard
                  key={item.id}
                  item={item}
                  status={statusBySetId.get(item.id)}
                />
              ))}
            </div>
          )}

          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={(nextPage) =>
              pushQuery({ q, part, difficulty, page: nextPage - 1 })
            }
            label="Phân trang bộ đề TOEIC"
            summary={`${data.totalItems} bộ đề`}
          />
        </>
      )}
    </main>
  );
}

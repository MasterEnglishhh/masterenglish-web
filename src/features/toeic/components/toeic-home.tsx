"use client";

import Link from "next/link";
import { useCallback, useMemo, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  PlayCircle,
  Search,
} from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { useApiResource } from "@/hooks/use-api-resource";
import { fetchHistory, fetchPracticeSets } from "@/features/practice";
import { difficultyClass, difficultyLabel } from "../lib/difficulty";
import { ToeicSetDetail } from "./toeic-set-detail";
import "../styles/toeic.css";

const partFilterChips = [
  { value: "", label: "Tất cả" },
  { value: "0", label: "Full Test (Nhiều Part)" },
  { value: "1", label: "Part 1" },
  { value: "2", label: "Part 2" },
  { value: "3", label: "Part 3" },
  { value: "4", label: "Part 4" },
  { value: "5", label: "Part 5" },
  { value: "6", label: "Part 6" },
  { value: "7", label: "Part 7" },
];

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
  const q = params.get("q") ?? "";
  const part = params.get("part") ?? "";
  const difficulty = params.get("difficulty") ?? "";
  const page = /^\d+$/.test(params.get("page") ?? "")
    ? Math.min(Number(params.get("page")), 100000)
    : 0;

  const loadSets = useCallback(
    (signal: AbortSignal) =>
      fetchPracticeSets({ q, partNumber: part, difficulty, page }, signal),
    [q, part, difficulty, page]
  );
  const { data, error, isLoading, reload } = useApiResource(loadSets);

  const loadInProgress = useCallback(
    (signal: AbortSignal) =>
      fetchHistory({ category: "TOEIC", status: "IN_PROGRESS", page: 0 }, signal),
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

  function selectPart(nextPart: string) {
    pushQuery({ q, part: nextPart, difficulty });
  }

  function paginate(nextPage: number) {
    pushQuery({ q, part, difficulty, page: nextPage - 1 });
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

      <section
        className="glass-card toeic-toolbar"
        aria-label="Tìm kiếm và lọc bộ đề TOEIC"
      >
        <form
          key={`${q}/${difficulty}`}
          className="toeic-search-form"
          onSubmit={applyForm}
        >
          <label className="toeic-search-field">
            Tìm bộ đề
            <span className="toeic-search-input-wrap">
              <Search size={16} className="toeic-search-icon" aria-hidden />
              <input
                name="q"
                type="search"
                maxLength={100}
                defaultValue={q}
                placeholder="Nhập tên bộ đề hoặc từ khóa..."
              />
            </span>
          </label>
          <label className="toeic-select-field">
            Độ khó
            <select
              name="difficulty"
              defaultValue={difficulty}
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
          <button className="btn-primary" type="submit">
            Tìm kiếm
          </button>
          {hasActiveFilter && (
            <Link href="/learn/toeic" className="btn-ghost">
              Xóa bộ lọc
            </Link>
          )}
        </form>

        <div
          className="toeic-part-chips"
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
                className={`toeic-chip ${active ? "active" : ""}`}
                onClick={() => selectPart(chip.value)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="study-actions">
        <Link
          href="/learn/results?category=TOEIC&status=IN_PROGRESS"
          className="btn-ghost"
        >
          Tiếp tục bài đang làm
        </Link>
        <Link href="/learn/results?category=TOEIC" className="btn-ghost">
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
                  <Link href="/learn/toeic" className="btn-primary">
                    Xem tất cả bộ đề
                  </Link>
                ) : undefined
              }
            >
              Thử thay bộ lọc hoặc quay lại khi có nội dung mới.
            </EmptyState>
          ) : (
            <div
              className={`toeic-catalog ${isLoading ? "is-loading" : ""}`}
              aria-busy={isLoading}
            >
              {data.items.map((item) => {
                const status = statusBySetId.get(item.id);
                const isFull = item.partNumber === null;
                return (
                  <article
                    key={item.id}
                    className="glass-card study-card toeic-card"
                  >
                    <div className="toeic-card-head">
                      <div className="toeic-card-badges">
                        <span
                          className={`toeic-badge ${isFull ? "toeic-badge-full" : "toeic-badge-part"}`}
                        >
                          {isFull ? "Full Test" : `Part ${item.partNumber}`}
                        </span>
                        {item.difficulty && (
                          <span
                            className={`toeic-badge ${difficultyClass[item.difficulty] ?? ""}`}
                          >
                            {difficultyLabel[item.difficulty]}
                          </span>
                        )}
                        {status?.hasInProgress ? (
                          <span className="toeic-status-badge in-progress">
                            <PlayCircle size={13} aria-hidden />
                            Đang làm dở
                          </span>
                        ) : status?.hasSubmitted ? (
                          <span className="toeic-status-badge submitted">
                            <CheckCircle2 size={13} aria-hidden />
                            Đã làm
                          </span>
                        ) : null}
                      </div>

                      <h2>{item.title}</h2>

                      <ul className="toeic-card-meta">
                        <li>
                          <Clock size={14} aria-hidden />
                          <span>
                            {item.timeLimitSeconds === null
                              ? "Không giới hạn"
                              : `${Math.ceil(item.timeLimitSeconds / 60)} phút`}
                          </span>
                        </li>
                        <li>
                          <FileText size={14} aria-hidden />
                          <span>
                            {item.questionCount === null
                              ? "Chọn khi mở đề"
                              : `${item.questionCount} câu`}
                          </span>
                        </li>
                        {item.groupCount > 0 && (
                          <li>
                            <Layers size={14} aria-hidden />
                            <span>{item.groupCount} nhóm</span>
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="toeic-card-footer">
                      <span className="section-kicker">
                        {isFull ? "NHIỀU PART" : `PART ${item.partNumber}`}
                      </span>
                      <Link
                        className="btn-primary btn-sm"
                        href={`/learn/toeic?set=${encodeURIComponent(item.id)}`}
                      >
                        Chi tiết
                        <ArrowRight size={15} aria-hidden />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={paginate}
            label="Phân trang bộ đề TOEIC"
            summary={`${data.totalItems} bộ đề`}
          />
        </>
      )}
    </main>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pagination } from "@/components/ui/data-display/pagination";
import { AttemptReview, fetchHistory, fetchResults } from "@/features/practice";
import { ProgressView } from "@/features/vocabulary";
import { useApiResource } from "@/hooks/use-api-resource";
import { dateRange } from "../date-range.model";
import { GrammarStatistics } from "./grammar-statistics";
import { MistakesView } from "./mistakes-view";
import { StatisticsPanel } from "./statistics-panel";

function ResultDetail({ id }: { id: string }) {
  const load = useCallback(
    (signal: AbortSignal) => fetchResults(id, signal),
    [id]
  );
  const { data, error, reload } = useApiResource(load);
  return (
    <>
      <div className="my-4 flex flex-wrap gap-3">
        <Link
          href="/learn/results"
          className={buttonVariants({ variant: "ghost", size: "md" })}
        >
          ← Lịch sử bài luyện
        </Link>
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {data ? (
        <AttemptReview attempt={data} />
      ) : (
        !error && <p role="status">Đang tải kết quả...</p>
      )}
    </>
  );
}

const subscribeNoop = () => () => {};

function History() {
  const params = useSearchParams();
  const router = useRouter();
  const category = params.get("category") ?? "";
  const status = params.get("status") ?? "";
  const page = /^\d+$/.test(params.get("page") ?? "")
    ? Math.min(Number(params.get("page")), 100000)
    : 0;
  const fromDraft = params.get("from") ?? "";
  const toDraft = params.get("to") ?? "";
  const today = useSyncExternalStore(
    subscribeNoop,
    () => new Date().toLocaleDateString("en-CA"),
    () => ""
  );
  const picked = today ? dateRange(fromDraft, toDraft, today) : {};
  const from = picked.range?.from;
  const to = picked.range?.to;
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchHistory({ category, status, page, from, to }, signal),
    [category, status, page, from, to]
  );
  const { data, error, isLoading, reload } = useApiResource(load);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/learn/results?${next}`);
  }
  function paginate(next: number) {
    const query = new URLSearchParams(params);
    query.set("page", String(next - 1));
    router.push(`/learn/results?${query}`);
  }

  return (
    <>
      <div className="my-5 flex flex-wrap items-end gap-4">
        <label className="text-ink grid min-w-0 flex-[1_1_160px] gap-2 font-bold">
          Loại bài
          <select
            className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full min-w-0 border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
            value={category}
            onChange={(e) => update("category", e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="GRAMMAR">Ngữ pháp</option>
            <option value="TOEIC">TOEIC</option>
            <option value="VOCABULARY">Từ vựng</option>
          </select>
        </label>
        <label className="text-ink grid min-w-0 flex-[1_1_160px] gap-2 font-bold">
          Trạng thái
          <select
            className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full min-w-0 border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
            value={status}
            onChange={(e) => update("status", e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="IN_PROGRESS">Đang làm</option>
            <option value="SUBMITTED">Đã nộp</option>
            <option value="ABANDONED">Đã đóng</option>
          </select>
        </label>
        <label className="text-ink grid min-w-0 flex-[1_1_160px] gap-2 font-bold">
          Từ ngày
          <input
            className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full min-w-0 border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
            type="date"
            max={today}
            value={fromDraft}
            onChange={(e) => update("from", e.target.value)}
          />
        </label>
        <label className="text-ink grid min-w-0 flex-[1_1_160px] gap-2 font-bold">
          Đến ngày
          <input
            className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full min-w-0 border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
            type="date"
            max={today}
            value={toDraft}
            onChange={(e) => update("to", e.target.value)}
          />
        </label>
      </div>
      {picked.error && <p role="status">{picked.error}</p>}
      <StatisticsPanel category={category} from={from} to={to} />
      {category === "GRAMMAR" && <GrammarStatistics from={from} to={to} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {isLoading && <p role="status">Đang tải lịch sử...</p>}
      {data && !isLoading && !error && (
        <>
          {data.items.length ? (
            <ul className="m-0 grid list-none gap-3 p-0">
              {data.items.map((item) => (
                <li key={item.id}>
                  <Card
                    variant="glass"
                    padding="none"
                    className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-5 py-5 break-words sm:px-6"
                  >
                    <div>
                      <h2 className="text-ink mt-0 font-black">
                        {item.category === "TOEIC"
                          ? "TOEIC"
                          : item.category === "GRAMMAR"
                            ? "Ngữ pháp"
                            : "Từ vựng"}{" "}
                        · {item.totalCount} câu
                      </h2>
                      <p className="text-text-muted m-0 leading-relaxed">
                        {new Date(item.startedAt).toLocaleString("vi-VN")} ·{" "}
                        {item.status === "IN_PROGRESS"
                          ? "Đang làm"
                          : item.status === "SUBMITTED"
                            ? "Đã nộp"
                            : "Đã đóng"}
                      </p>
                      {item.status === "SUBMITTED" && (
                        <p className="text-text-muted m-0 leading-relaxed">
                          {item.correctCount ?? 0}/{item.totalCount} câu đúng
                          {item.category !== "TOEIC" && item.score !== null
                            ? ` · ${item.score}%`
                            : ""}
                        </p>
                      )}
                    </div>
                    {item.status !== "ABANDONED" && (
                      <Link
                        className={buttonVariants({
                          variant: "primary",
                          size: "md",
                        })}
                        href={`/learn/${item.status === "SUBMITTED" ? "results" : "practice"}?attempt=${item.id}`}
                      >
                        {item.status === "SUBMITTED"
                          ? "Xem kết quả"
                          : "Tiếp tục làm bài"}
                      </Link>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Chưa có bài luyện phù hợp"
              action={
                <div className="my-4 flex flex-wrap gap-3">
                  <Link
                    href="/learn/grammar"
                    className={buttonVariants({
                      variant: "primary",
                      size: "md",
                    })}
                  >
                    Luyện ngữ pháp
                  </Link>
                  <Link
                    href="/learn/toeic"
                    className={buttonVariants({ variant: "ghost", size: "md" })}
                  >
                    Luyện TOEIC
                  </Link>
                </div>
              }
            >
              Bài đang làm và kết quả đã nộp sẽ xuất hiện ở đây.
            </EmptyState>
          )}
          <Pagination
            page={page + 1}
            totalPages={data.totalPages}
            hasNext={data.hasNext}
            onChange={paginate}
            summary={`${data.totalItems} lượt luyện`}
            label="Phân trang lịch sử bài luyện"
          />
        </>
      )}
    </>
  );
}

export function ResultsPage() {
  const params = useSearchParams();
  const attempt = params.get("attempt");
  const view = params.get("view");
  const vocabulary = view === "vocabulary";
  const mistakes = view === "mistakes";
  return (
    <main
      className={`learning-content inner-page ${attempt ? "exam-page w-full max-w-[1680px] min-w-0 px-[clamp(16px,2vw,32px)]" : ""}`}
    >
      <div className="page-heading">
        <span className="section-kicker">KẾT QUẢ / NHÌN LẠI ĐỂ ĐI TIẾP</span>
        <h1>
          Mỗi lần luyện, <em>một điều hiểu thêm.</em>
        </h1>
        <p>
          Lịch sử bài luyện, thống kê, sổ lỗi sai và tiến độ học tập của bạn.
        </p>
      </div>
      <nav className="my-4 flex flex-wrap gap-3" aria-label="Nhóm kết quả">
        <Link
          href="/learn/results"
          className={buttonVariants({
            variant: !vocabulary && !mistakes ? "primary" : "ghost",
            size: "md",
          })}
          aria-current={!vocabulary && !mistakes ? "page" : undefined}
        >
          Ngữ pháp &amp; TOEIC
        </Link>
        <Link
          href="/learn/results?view=mistakes"
          className={buttonVariants({
            variant: mistakes ? "primary" : "ghost",
            size: "md",
          })}
          aria-current={mistakes ? "page" : undefined}
        >
          Sổ lỗi sai
        </Link>
        <Link
          href="/learn/results?view=vocabulary"
          className={buttonVariants({
            variant: vocabulary ? "primary" : "ghost",
            size: "md",
          })}
          aria-current={vocabulary ? "page" : undefined}
        >
          Tiến độ từ vựng
        </Link>
      </nav>
      {attempt ? (
        <ResultDetail key={attempt} id={attempt} />
      ) : mistakes ? (
        <MistakesView />
      ) : vocabulary ? (
        <ProgressView />
      ) : (
        <History />
      )}
    </main>
  );
}

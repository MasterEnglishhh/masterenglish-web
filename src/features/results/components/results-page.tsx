"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProgressView } from "@/features/vocabulary";
import {
  AttemptReview,
  fetchHistory,
  fetchResults,
  fetchTopicStatistics,
} from "@/features/practice";
import { isRecord } from "@/lib/http/api-validation";
import { requestJson } from "@/lib/http/http";
import { useApiResource } from "@/hooks/use-api-resource";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";
import { StatisticsPanel } from "./statistics-panel";
import { dateRange } from "../date-range.model";
import { MistakesView } from "./mistakes-view";

function ResultDetail({ id }: { id: string }) {
  const load = useCallback(
    (signal: AbortSignal) => fetchResults(id, signal),
    [id]
  );
  const { data, error, reload } = useApiResource(load);
  return (
    <>
      <div className="study-actions">
        <Link href="/learn/results" className="btn-ghost">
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

function GrammarStatistics({ from, to }: { from?: string; to?: string }) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [statsRes, topicsRes] = await Promise.all([
        fetchTopicStatistics(signal, from && to ? { from, to } : undefined),
        requestJson<{ topicId: string; name: string }[]>(
          "/api/v1/grammar/progress/topics",
          {
            signal,
            validate: (v) =>
              Array.isArray(v) &&
              v.every(
                (t) =>
                  isRecord(t) &&
                  typeof t.topicId === "string" &&
                  typeof t.name === "string"
              ),
          }
        ),
      ]);
      if (!statsRes.ok) return statsRes;
      const topicNames: Record<string, string> = {};
      if (topicsRes.ok) {
        for (const t of topicsRes.data) topicNames[t.topicId] = t.name;
      }
      return {
        ...statsRes,
        data: { stats: statsRes.data, topicNames },
      };
    },
    [from, to]
  );
  const { data, error, reload } = useApiResource(load);
  return (
    <section className="glass-card study-card">
      <h2>Thống kê ngữ pháp theo chủ điểm</h2>
      <p>Tổng hợp các câu đã nộp, bao gồm bài luyện kết hợp nhiều chủ điểm.</p>
      {error && (
        <ErrorState variant="inline" message={error} onRetry={reload} />
      )}
      {data ? (
        data.stats.length ? (
          <ul className="study-list">
            {data.stats.map((item) => (
              <li key={item.topicId}>
                <Link href={`/learn/grammar?topic=${item.topicId}`}>
                  <strong>
                    {data.topicNames[item.topicId] ?? `Chủ điểm · ${item.topicId.slice(0, 8)}`}
                  </strong>
                  <span>
                    {item.attemptCount} lượt · {item.correctCount}/
                    {item.questionCount} câu đúng ·{" "}
                    {item.accuracyPercent === null
                      ? "Chưa có dữ liệu"
                      : `${item.accuracyPercent}%`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có thống kê từ bài luyện đã nộp.</p>
        )
      ) : (
        !error && <p role="status">Đang tải thống kê...</p>
      )}
    </section>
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
    (signal: AbortSignal) => fetchHistory({ category, status, page, from, to }, signal),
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
      <div className="study-form">
        <label>
          Loại bài
          <select
            value={category}
            onChange={(e) => update("category", e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="GRAMMAR">Ngữ pháp</option>
            <option value="TOEIC">TOEIC</option>
            <option value="VOCABULARY">Từ vựng</option>
          </select>
        </label>
        <label>
          Trạng thái
          <select
            value={status}
            onChange={(e) => update("status", e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="IN_PROGRESS">Đang làm</option>
            <option value="SUBMITTED">Đã nộp</option>
            <option value="ABANDONED">Đã đóng</option>
          </select>
        </label>
        <label>
          Từ ngày
          <input type="date" max={today} value={fromDraft} onChange={(e) => update("from", e.target.value)} />
        </label>
        <label>
          Đến ngày
          <input type="date" max={today} value={toDraft} onChange={(e) => update("to", e.target.value)} />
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
            <ul className="study-list practice-history">
              {data.items.map((item) => (
                <li key={item.id} className="glass-card study-card">
                  <div>
                    <h2>
                      {item.category === "TOEIC"
                        ? "TOEIC"
                        : item.category === "GRAMMAR"
                          ? "Ngữ pháp"
                          : "Từ vựng"}{" "}
                      · {item.totalCount} câu
                    </h2>
                    <p>
                      {new Date(item.startedAt).toLocaleString("vi-VN")} ·{" "}
                      {item.status === "IN_PROGRESS"
                        ? "Đang làm"
                        : item.status === "SUBMITTED"
                          ? "Đã nộp"
                          : "Đã đóng"}
                    </p>
                    {item.status === "SUBMITTED" && (
                      <p>
                        {item.correctCount ?? 0}/{item.totalCount} câu đúng
                        {item.category !== "TOEIC" && item.score !== null
                          ? ` · ${item.score}%`
                          : ""}
                      </p>
                    )}
                  </div>
                  {item.status !== "ABANDONED" && (
                    <Link
                      className="btn-primary"
                      href={`/learn/${item.status === "SUBMITTED" ? "results" : "practice"}?attempt=${item.id}`}
                    >
                      {item.status === "SUBMITTED"
                        ? "Xem kết quả"
                        : "Tiếp tục làm bài"}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Chưa có bài luyện phù hợp"
              action={
                <div className="study-actions">
                  <Link href="/learn/grammar" className="btn-primary">
                    Luyện ngữ pháp
                  </Link>
                  <Link href="/learn/toeic" className="btn-ghost">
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
    <main className={`learning-content inner-page ${attempt ? "exam-page" : ""}`}>
      <div className="page-heading">
        <span className="section-kicker">KẾT QUẢ / NHÌN LẠI ĐỂ ĐI TIẾP</span>
        <h1>
          Mỗi lần luyện, <em>một điều hiểu thêm.</em>
        </h1>
        <p>Lịch sử bài luyện, thống kê, sổ lỗi sai và tiến độ học tập của bạn.</p>
      </div>
      <nav className="study-actions" aria-label="Nhóm kết quả">
        <Link
          href="/learn/results"
          className={!vocabulary && !mistakes ? "btn-primary" : "btn-ghost"}
          aria-current={!vocabulary && !mistakes ? "page" : undefined}
        >
          Ngữ pháp & TOEIC
        </Link>
        <Link
          href="/learn/results?view=mistakes"
          className={mistakes ? "btn-primary" : "btn-ghost"}
          aria-current={mistakes ? "page" : undefined}
        >
          Sổ lỗi sai
        </Link>
        <Link
          href="/learn/results?view=vocabulary"
          className={vocabulary ? "btn-primary" : "btn-ghost"}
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

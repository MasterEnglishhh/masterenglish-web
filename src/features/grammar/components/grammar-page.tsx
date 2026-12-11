"use client";

import { useCallback, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { isUuid } from "@/lib/http/api-validation";
import { useApiResource } from "@/hooks/use-api-resource";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";
import { pageFromQuery } from "@/lib/http/pagination";
import {
  fetchTopics,
  fetchLessons,
  fetchLessonProgress,
  fetchTopicProgress,
  GRAMMAR_DIFFICULTIES,
  type TopicFilters,
} from "../lib/grammar-client";
import {
  useMixedPractice,
  MIXED_MAX_TOPICS,
} from "../hooks/use-mixed-practice";
import { MixedPracticeLauncher } from "./mixed-practice-launcher";
import { LessonView } from "./lesson-view";
import { GrammarPracticeLauncher } from "./grammar-practice-launcher";

const DIFFICULTY_LABELS: Record<string, string> = {
  BASIC: "Cơ bản",
  INTERMEDIATE: "Trung cấp",
  ADVANCED: "Nâng cao",
};

const topicsHref = ({ q, difficulty }: TopicFilters, page = 0) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (difficulty) params.set("difficulty", difficulty);
  if (page) params.set("page", String(page));
  return params.size ? `/learn/grammar?${params}` : "/learn/grammar";
};

function TopicFilterForm({ q = "", difficulty = "" }: TopicFilters) {
  const router = useRouter();
  const [draft, setDraft] = useState({ q, difficulty });
  function submit(event: FormEvent) {
    event.preventDefault();
    router.push(
      topicsHref({ q: draft.q.trim(), difficulty: draft.difficulty })
    );
  }
  return (
    <form
      className="study-form grammar-topic-filter"
      onSubmit={submit}
      role="search"
    >
      <label>
        Tìm chủ điểm
        <input
          type="search"
          maxLength={200}
          placeholder="Ví dụ: câu bị động"
          value={draft.q}
          onChange={(event) => setDraft({ ...draft, q: event.target.value })}
        />
      </label>
      <label>
        Độ khó
        <select
          value={draft.difficulty}
          onChange={(event) =>
            setDraft({ ...draft, difficulty: event.target.value })
          }
        >
          <option value="">Tất cả</option>
          {GRAMMAR_DIFFICULTIES.map((level) => (
            <option key={level} value={level}>
              {DIFFICULTY_LABELS[level] ?? level}
            </option>
          ))}
        </select>
      </label>
      <button className="btn-ghost" type="submit">
        Lọc
      </button>
    </form>
  );
}

function Topics({
  page,
  q,
  difficulty,
}: {
  page: number;
  q: string;
  difficulty: string;
}) {
  const router = useRouter();
  const load = useCallback(
    (signal: AbortSignal) => fetchTopics(page, signal, { q, difficulty }),
    [page, q, difficulty]
  );
  const mixed = useMixedPractice();
  const progressLoad = useCallback(
    (signal: AbortSignal) => fetchTopicProgress(signal),
    []
  );
  const { data, error, reload, isLoading } = useApiResource(load);
  const topicProgress = useApiResource(progressLoad);
  const progressByTopic = new Map(
    (topicProgress.data ?? []).map((p) => [p.topicId, p])
  );
  if (!data)
    return error ? (
      <ErrorState message={error} onRetry={reload} />
    ) : (
      <p role="status">Đang tải chủ điểm...</p>
    );
  return (
    <>
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      <TopicFilterForm
        key={`${q}|${difficulty}`}
        q={q}
        difficulty={difficulty}
      />
      {(data.totalItems > 1 || mixed.topicIds.length > 0) && (
        <MixedPracticeLauncher mixed={mixed} />
      )}
      {data.items.length === 0 ? (
        <EmptyState
          title={
            q || difficulty
              ? "Không có chủ điểm khớp bộ lọc"
              : "Chưa có chủ điểm ngữ pháp"
          }
        >
          {q || difficulty
            ? "Thử từ khóa khác hoặc bỏ lọc độ khó."
            : "Bài học đã xuất bản sẽ xuất hiện tại đây."}
        </EmptyState>
      ) : (
        <div className="study-grid study-grid-two">
          {data.items.map((topic) => {
            const prog = progressByTopic.get(topic.id);
            return (
              <article
                key={topic.id}
                className="glass-card study-card grammar-topic-card"
              >
                <h2>{topic.name}</h2>
                <p>{topic.description}</p>
                {(topic.difficulty || prog) && (
                  <ul className="grammar-topic-meta">
                    {topic.difficulty && (
                      <li>
                        {DIFFICULTY_LABELS[topic.difficulty] ??
                          topic.difficulty}
                      </li>
                    )}
                    {prog && (
                      <li>
                        {prog.completedLessonCount}/{prog.totalLessonCount} bài
                        đã học
                      </li>
                    )}
                    {prog?.hasUpdate && <li>Có bản cập nhật mới</li>}
                  </ul>
                )}
                <div className="grammar-topic-actions">
                  <label className="study-check">
                    <input
                      type="checkbox"
                      aria-label={`Chọn ${topic.name} để luyện trộn`}
                      checked={mixed.topicIds.includes(topic.id)}
                      disabled={
                        mixed.locked ||
                        (!mixed.topicIds.includes(topic.id) &&
                          mixed.topicIds.length >= MIXED_MAX_TOPICS)
                      }
                      onChange={() => mixed.toggle(topic.id)}
                    />
                    Chọn để luyện trộn
                  </label>
                  <Link
                    className="btn-primary"
                    href={`/learn/grammar?topic=${encodeURIComponent(topic.id)}`}
                  >
                    Xem bài học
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
        busy={isLoading}
        onChange={(next) =>
          router.push(topicsHref({ q, difficulty }, next - 1))
        }
        label="Phân trang chủ điểm ngữ pháp"
      />
    </>
  );
}

function Topic({ id, practice }: { id: string; practice: boolean }) {
  const load = useCallback(
    (signal: AbortSignal) => fetchLessons(id, signal),
    [id]
  );
  const progressLoad = useCallback(
    (signal: AbortSignal) => fetchLessonProgress(signal),
    []
  );
  const lessons = useApiResource(load);
  const progress = useApiResource(progressLoad);
  if (!lessons.data)
    return lessons.error ? (
      <ErrorState message={lessons.error} onRetry={lessons.reload} />
    ) : (
      <p role="status">Đang tải danh sách bài học...</p>
    );
  return (
    <>
      <div className="study-actions">
        <Link className="btn-ghost" href="/learn/grammar">
          ← Tất cả chủ điểm
        </Link>
        <Link
          className="btn-primary"
          href={`/learn/grammar?topic=${encodeURIComponent(id)}&mode=practice`}
        >
          Luyện chủ điểm
        </Link>
      </div>
      {lessons.error && (
        <ErrorState
          message={lessons.error}
          onRetry={lessons.reload}
          variant="inline"
        />
      )}
      {progress.error && (
        <ErrorState
          message={progress.error}
          onRetry={progress.reload}
          variant="inline"
        />
      )}
      {practice && <GrammarPracticeLauncher topicId={id} />}
      {lessons.data.length === 0 ? (
        <EmptyState title="Chưa có bài học đã xuất bản">
          Bạn có thể quay lại sau hoặc chọn một chủ điểm khác.
        </EmptyState>
      ) : (
        <ul className="study-list">
          {lessons.data.map((lesson) => {
            const state = progress.data?.find(
              (p) => p.lessonId === lesson.id
            )?.state;
            return (
              <li key={lesson.id} className="glass-card study-card">
                <Link
                  href={`/learn/grammar?lesson=${encodeURIComponent(lesson.id)}`}
                >
                  <strong>{lesson.title}</strong>
                  <span>
                    {lesson.estimatedMinutes === null
                      ? "Tự học"
                      : `${lesson.estimatedMinutes} phút`}{" "}
                    ·{" "}
                    {state === "COMPLETED"
                      ? "Đã hoàn thành"
                      : state === "IN_PROGRESS"
                        ? "Đang học"
                        : progress.data
                          ? "Chưa bắt đầu"
                          : "Chưa tải tiến độ"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function GrammarPageView() {
  const params = useSearchParams();
  const lesson = params.get("lesson");
  const topic = params.get("topic");
  const invalid =
    (lesson !== null && !isUuid(lesson)) || (topic !== null && !isUuid(topic));
  return (
    <main className="learning-content inner-page grammar-page">
      <header className="page-heading">
        <span className="section-kicker">
          Ngữ pháp / Bài học &amp; luyện tập
        </span>
        <h1>
          Hiểu cấu trúc. <em>Dùng được trong câu.</em>
        </h1>
        <p>Chọn chủ điểm, đọc bài học và luyện tập theo tiến độ của bạn.</p>
      </header>
      {invalid ? (
        <ErrorState message="Mã bài học hoặc chủ điểm không hợp lệ." />
      ) : lesson ? (
        <LessonView key={lesson} id={lesson} />
      ) : topic ? (
        <Topic
          key={topic}
          id={topic}
          practice={params.get("mode") === "practice"}
        />
      ) : (
        <Topics
          page={pageFromQuery(params.get("page"))}
          q={params.get("q")?.slice(0, 200) ?? ""}
          difficulty={
            GRAMMAR_DIFFICULTIES.find(
              (level) => level === params.get("difficulty")
            ) ?? ""
          }
        />
      )}
    </main>
  );
}

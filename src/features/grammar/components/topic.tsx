import { useCallback } from "react";
import Link from "next/link";
import { useApiResource } from "@/hooks/use-api-resource";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { fetchLessons, fetchLessonProgress } from "../grammar.api";
import { GrammarPracticeLauncher } from "./grammar-practice-launcher";

export function Topic({ id, practice }: { id: string; practice: boolean }) {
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
        <Link
          className={buttonVariants({ variant: "ghost" })}
          href="/learn/grammar"
        >
          ← Tất cả chủ điểm
        </Link>
        <Link
          className={buttonVariants({ variant: "primary" })}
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
              <li
                key={lesson.id}
                className="glass-card study-card min-w-0 p-[24px] wrap-anywhere [&_h2]:[margin-top:0] [&_h2]:font-black [&_h3]:[margin-top:0] [&_h3]:font-black [&_p]:[line-height:1.6] [&_p]:[color:var(--text-muted)] [@media(max-width:700px)]:p-[20px]"
              >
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

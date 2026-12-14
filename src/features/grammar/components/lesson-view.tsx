"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { useStudySession } from "@/features/learning";
import { useGrammarLesson } from "../hooks/use-grammar-lesson";
import type { LessonBlock } from "../grammar.model";

function Block({ block, index }: { block: LessonBlock; index: number }) {
  if (block.type === "heading")
    return <h3 id={`lesson-block-${index}`}>{block.text}</h3>;
  if (block.type === "paragraph") return <p>{block.text}</p>;
  if (block.type === "note")
    return (
      <aside className="lesson-note [border-radius:var(--radius-sm)] p-[16px] [background:var(--lavender-wash)]">
        {block.text}
      </aside>
    );
  if (block.type === "example")
    return (
      <blockquote className="lesson-example [margin-inline:0] p-[16px] [border-left:3px_solid_var(--indigo)]">
        <p lang="en">{block.example_en}</p>
        {block.example_vi && <p>{block.example_vi}</p>}
      </blockquote>
    );
  if (block.type === "table")
    return (
      <div
        className="lesson-table [max-width:100%] [overflow-x:auto] [&_table]:w-full [&_table]:[border-collapse:collapse] [&_td]:[min-width:100px] [&_td]:p-[12px] [&_td]:[border:1px_solid_var(--border-subtle)]"
        role="region"
        aria-label="Bảng nội dung bài học"
        tabIndex={0}
      >
        <table>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return null;
}

export function LessonView({ id }: { id: string }) {
  const {
    data,
    error,
    reload,
    isLoading,
    begin,
    complete,
    isSaving,
    saveError,
    startError,
  } = useGrammarLesson(id);
  const tracking = useStudySession("LESSON", id, Boolean(data));
  if (!data)
    return error ? (
      <ErrorState message={error} onRetry={reload} idSuffix="-lesson-error" />
    ) : (
      <p role="status">Đang tải bài học...</p>
    );
  const { lesson, progress, warning } = data;
  return (
    <>
      <div className="study-actions">
        <Link
          className={buttonVariants({ variant: "ghost", size: "sm" })}
          href={`/learn/grammar?topic=${encodeURIComponent(lesson.topicId)}`}
        >
          ← Danh sách bài học
        </Link>
      </div>
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {warning && (
        <ErrorState message={warning} onRetry={reload} variant="inline" />
      )}
      {tracking.warning && <p role="status">{tracking.warning}</p>}
      <div className="lesson-layout grid [grid-template-columns:minmax(180px,_240px)_minmax(0,_1fr)] [align-items:start] gap-[24px] [@media(max-width:700px)]:[grid-template-columns:minmax(0,_1fr)]">
        <details
          className="glass-card study-card lesson-toc sticky [top:100px] min-w-0 p-[24px] wrap-anywhere [&_h2]:[margin-top:0] [&_h2]:font-black [&_h3]:[margin-top:0] [&_h3]:font-black [&_p]:[line-height:1.6] [&_p]:[color:var(--text-muted)] [@media(max-width:700px)]:[position:static] [@media(max-width:700px)]:p-[20px]"
          open
        >
          <summary>Mục lục bài học</summary>
          <ul className="study-list">
            {lesson.body.blocks.map((block, index) =>
              block.type === "heading" ? (
                <li key={index}>
                  <a href={`#lesson-block-${index}`}>{block.text}</a>
                </li>
              ) : null
            )}
          </ul>
        </details>
        <article className="glass-card study-card lesson-body min-w-0 p-[24px] [line-height:1.75] wrap-anywhere [&_h2]:[margin-top:0] [&_h2]:font-black [&_h3]:[margin-top:0] [&_h3]:font-black [&_p]:[line-height:1.6] [&_p]:[color:var(--text-muted)] [&>p]:[max-width:65ch] [@media(max-width:700px)]:p-[20px]">
          <h2>{lesson.title}</h2>
          <p>
            {lesson.estimatedMinutes === null
              ? "Học theo nhịp của bạn"
              : `Khoảng ${lesson.estimatedMinutes} phút`}{" "}
            ·{" "}
            {progress?.state === "COMPLETED"
              ? "Đã hoàn thành"
              : progress
                ? "Đang học"
                : "Chưa xác định tiến độ"}
          </p>
          {lesson.body.blocks.map((block, index) => (
            <Block key={index} block={block} index={index} />
          ))}
          {saveError && (
            <ErrorState
              message={saveError}
              onRetry={complete}
              variant="inline"
            />
          )}
          {startError && (
            <ErrorState
              message={startError}
              onRetry={() => void begin()}
              variant="inline"
            />
          )}
          <div className="study-actions">
            <Button
              variant="primary"
              disabled={
                isSaving || isLoading || progress?.state === "COMPLETED"
              }
              onClick={() => void complete()}
            >
              {isSaving
                ? "Đang lưu..."
                : progress?.state === "COMPLETED"
                  ? "Đã hoàn thành bài học"
                  : "Hoàn thành bài học"}
            </Button>
            <Link
              className={buttonVariants({ variant: "ghost" })}
              href={`/learn/grammar?topic=${encodeURIComponent(lesson.topicId)}&mode=practice`}
            >
              Luyện chủ điểm này
            </Link>
          </div>
        </article>
      </div>
    </>
  );
}

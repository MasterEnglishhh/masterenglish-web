"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ExamUnit } from "./exam-units";
import { MaterialReferences } from "./material-references";
import { Materials } from "./materials";
import type { Material, PracticeGroup, Question, ReviewQuestion } from "./practice.model";
import { formatExplanation, formatSpeakerLabel } from "./review-format";

const SURFACE_CARD_CLASSES =
  "border rounded-card-lg md:rounded-card-xl shadow-[var(--glass-shadow)] min-w-0 p-[clamp(20px,4vw,32px)] scroll-mt-[90px] md:scroll-mt-[210px]";

export function QuestionCard({
  question,
  group,
  selected,
  disabled,
  flagged,
  focused,
  onSelect,
  onToggleFlag,
  onFocusQuestion,
  review,
}: {
  question: Question;
  group?: PracticeGroup;
  selected: string | null;
  disabled?: boolean;
  flagged?: boolean;
  focused?: boolean;
  onSelect?: (id: string, selected: string | null) => void;
  onToggleFlag?: (id: string) => void;
  onFocusQuestion?: (id: string) => void;
  review?: ReviewQuestion;
}) {
  const isCompact = question.options.every(
    (option) => !option.body?.trim() || option.body.trim() === `Phương án ${option.label}`,
  );
  const optionsDisabled = Boolean(disabled || review);

  return (
    <article
      data-focused={focused ? "true" : undefined}
      className={cn(
        SURFACE_CARD_CLASSES,
        "bg-[var(--glass-bg-solid)] [content-visibility:auto] [contain-intrinsic-size:auto_320px]",
        focused ? "border-indigo" : "border-[var(--glass-line)]",
      )}
      id={`question-${question.snapshotId}`}
      onClick={() => onFocusQuestion?.(question.snapshotId)}
      onFocus={() => onFocusQuestion?.(question.snapshotId)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="m-0 mb-[18px] font-bold">
          Câu {question.displayNumber}
          {question.partNumber ? ` · Part ${question.partNumber}` : ""}
        </h3>
        <div className="flex items-center gap-2">
          {!review && onToggleFlag && (
            <button
              type="button"
              aria-pressed={flagged}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(question.snapshotId);
              }}
              className={cn(
                "cursor-pointer rounded-control border px-2.5 py-1 text-[0.85rem] font-semibold [@media(pointer:coarse)]:min-h-11",
                flagged
                  ? "border-warning bg-warning-soft text-warning-ink"
                  : "border-border-subtle bg-transparent text-text-muted",
              )}
            >
              {flagged ? "★ Đã gắn cờ" : "☆ Gắn cờ"}
            </button>
          )}
          {review && (
            <strong className={review.answer.isCorrect ? "text-success" : "text-danger"}>
              {review.answer.selectedOptionId === null
                ? "Chưa trả lời"
                : review.answer.isCorrect
                  ? "Trả lời đúng"
                  : "Chưa đúng"}
            </strong>
          )}
        </div>
      </div>

      <Materials materials={question.materials} scope={question.snapshotId} />
      {question.prompt && (
        <p className="whitespace-pre-wrap text-[1.15rem] leading-[1.7]">{question.prompt}</p>
      )}
      {question.blankKey && (
        <p>
          Chọn đáp án cho chỗ trống <strong>{question.blankKey}</strong>.
        </p>
      )}
      {question.insertSentence && (
        <blockquote className="my-4 rounded-control bg-lavender-wash p-4">
          Câu cần chèn: <strong>{question.insertSentence}</strong>
        </blockquote>
      )}
      <MaterialReferences
        refs={question.refs}
        question={question}
        group={group}
        label="Học liệu tham chiếu"
      />

      <fieldset
        data-compact={isCompact ? "true" : undefined}
        disabled={optionsDisabled}
        className={cn(
          "my-5 grid min-w-0 gap-3 border-0 p-0",
          isCompact && "max-w-[440px] grid-cols-[repeat(auto-fit,minmax(64px,1fr))]",
        )}
      >
        <legend className="sr-only">Đáp án câu {question.displayNumber}</legend>
        {question.options.map((option) => {
          const isSelected = selected === option.optionId;
          const isCorrectOption = review?.review.correctOptionId === option.optionId;
          const isWrongSelected = Boolean(review && isSelected && !review.answer.isCorrect);
          return (
            <label
              key={option.optionId}
              data-selected={isSelected ? "true" : undefined}
              data-correct={isCorrectOption ? "true" : undefined}
              data-wrong={isWrongSelected ? "true" : undefined}
              className={cn(
                "flex min-h-[52px] items-center gap-2.5 rounded-control border border-border-subtle p-3 [overflow-wrap:anywhere] focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-indigo md:gap-3 md:p-3.5",
                optionsDisabled ? "cursor-default" : "cursor-pointer",
                isCompact && "flex-wrap justify-center",
                isSelected && "border-indigo bg-lavender-wash",
                isCorrectOption && "border-success bg-[rgba(39,112,84,0.08)]",
                isWrongSelected && "border-danger bg-[rgba(220,38,38,0.08)]",
              )}
            >
              <input
                type="radio"
                className="size-[18px] flex-none accent-indigo"
                name={`answer-${question.snapshotId}`}
                checked={isSelected}
                value={option.optionId}
                onChange={() => {
                  onFocusQuestion?.(question.snapshotId);
                  onSelect?.(question.snapshotId, option.optionId);
                }}
              />
              <strong>{option.label}</strong>
              {option.body?.trim() &&
                option.body.trim() !== `Phương án ${option.label}` && (
                  <span className="min-w-0 flex-1 whitespace-pre-wrap">{option.body}</span>
                )}
              {isCorrectOption && (
                <small className="max-md:max-w-[60px]">Đáp án đúng</small>
              )}
            </label>
          );
        })}
      </fieldset>

      {!review && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || selected === null}
          onClick={() => onSelect?.(question.snapshotId, null)}
        >
          Bỏ lựa chọn
        </Button>
      )}

      {review && (
        <div className="mt-6 border-t border-border-subtle pt-5 leading-[1.7] [&_p]:m-0 [&_p]:mb-2 [&_p]:[overflow-wrap:anywhere] [&_p:last-child]:mb-0">
          <h4>Đáp án đúng: {review.review.correctOptionLabel}</h4>
          {formatExplanation(review.review.explanation).map((block, i) => (
            <p key={i}>{block}</p>
          ))}
          {review.review.promptTranscript && (() => {
            const speaker = formatSpeakerLabel(review.review.promptTranscript.speaker);
            return (
              <p>
                <strong>Câu hỏi nghe{speaker ? ` · ${speaker}` : ""}: </strong>
                {review.review.promptTranscript.text}
              </p>
            );
          })()}
          {!!review.review.optionTranscripts.length && (
            <>
              <h4>Nội dung các phương án</h4>
              <ul>
                {review.review.optionTranscripts.map((t) => {
                  const speaker = formatSpeakerLabel(t.speaker);
                  return (
                    <li key={t.label}>
                      <strong>
                        {t.label}
                        {speaker ? ` · ${speaker}` : ""}:{" "}
                      </strong>
                      {t.text}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <MaterialReferences
            refs={review.review.evidence}
            question={question}
            group={group}
            label="Dẫn chứng"
          />
        </div>
      )}
    </article>
  );
}

export function ExamUnitView({
  unit,
  selected = {},
  flagged,
  focusedQuestionId,
  disabled,
  onSelect,
  onToggleFlag,
  onFocusQuestion,
  review = false,
}: {
  unit: ExamUnit;
  selected?: Record<string, string | null>;
  flagged?: Set<string>;
  focusedQuestionId?: string | null;
  disabled?: boolean;
  onSelect?: (id: string, option: string | null) => void;
  onToggleFlag?: (id: string) => void;
  onFocusQuestion?: (id: string) => void;
  review?: boolean;
}) {
  const renderCard = (q: Question) => (
    <QuestionCard
      key={q.snapshotId}
      question={q}
      group={unit.group}
      selected={
        review ? (q as ReviewQuestion).answer.selectedOptionId : (selected[q.snapshotId] ?? null)
      }
      disabled={disabled}
      flagged={flagged?.has(q.snapshotId)}
      focused={focusedQuestionId === q.snapshotId}
      onSelect={onSelect}
      onToggleFlag={onToggleFlag}
      onFocusQuestion={onFocusQuestion}
      review={review ? (q as ReviewQuestion) : undefined}
    />
  );

  if (!unit.group) {
    return <div className="mx-auto w-full min-w-0 max-w-[900px]">{unit.questions.map(renderCard)}</div>;
  }

  return (
    <section
      className="grid grid-cols-1 gap-5 @min-[820px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] @min-[820px]:items-start"
      aria-label={unit.group.title ?? `Nhóm Part ${unit.group.partNumber}`}
    >
      <div
        className={cn(
          SURFACE_CARD_CLASSES,
          "border-[var(--glass-line)] bg-[#fcfcf9] @min-[820px]:sticky @min-[820px]:top-[196px] @min-[820px]:max-h-[calc(100dvh-216px)] @min-[820px]:overflow-y-auto",
        )}
      >
        <h2>{unit.group.title ?? `Part ${unit.group.partNumber} · Nhóm ${unit.group.ordinal}`}</h2>
        {unit.group.speakerCount && <p>{unit.group.speakerCount} người nói</p>}
        <Materials materials={unit.group.materials} scope={unit.group.groupSnapshotId} />
        {review && (
          <Materials
            materials={unit.group.reviewMaterials ?? []}
            scope={unit.group.groupSnapshotId}
            review
          />
        )}
      </div>
      <div className="grid min-w-0 gap-4">{unit.questions.map(renderCard)}</div>
    </section>
  );
}

export function Questions({
  groups,
  questions,
  selected = {},
  disabled,
  onSelect,
  review = false,
}: {
  groups: (PracticeGroup & { reviewMaterials?: Material[] })[];
  questions: Question[];
  selected?: Record<string, string | null>;
  disabled?: boolean;
  onSelect?: (id: string, option: string | null) => void;
  review?: boolean;
}) {
  const grouped = new Map(groups.map((g) => [g.groupSnapshotId, g]));
  const displayed = new Set<string>();
  return (
    <div className="@container grid grid-cols-1 gap-5">
      {questions.map((q) => {
        const group = q.groupSnapshotId ? grouped.get(q.groupSnapshotId) : undefined;
        if (!group) {
          return (
            <ExamUnitView
              key={q.snapshotId}
              unit={{ id: q.snapshotId, partNumber: q.partNumber, questions: [q] }}
              selected={selected}
              disabled={disabled}
              onSelect={onSelect}
              review={review}
            />
          );
        }
        if (displayed.has(group.groupSnapshotId)) return null;
        displayed.add(group.groupSnapshotId);
        return (
          <ExamUnitView
            key={group.groupSnapshotId}
            unit={{
              id: group.groupSnapshotId,
              partNumber: group.partNumber,
              group,
              questions: questions.filter((item) => item.groupSnapshotId === group.groupSnapshotId),
            }}
            selected={selected}
            disabled={disabled}
            onSelect={onSelect}
            review={review}
          />
        );
      })}
    </div>
  );
}

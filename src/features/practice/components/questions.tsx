"use client";

import { Materials } from "./materials";
import { MaterialReferences } from "./material-references";
import type { ExamUnit } from "../lib/exam-units";
import { formatExplanation, formatSpeakerLabel } from "../lib/review-format";
import type {
  Material,
  PracticeGroup,
  Question,
  ReviewQuestion,
} from "../types/practice";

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
  return (
    <article
      className={`practice-question ${focused ? "focused" : ""}`}
      id={`question-${question.snapshotId}`}
      onClick={() => onFocusQuestion?.(question.snapshotId)}
      onFocus={() => onFocusQuestion?.(question.snapshotId)}
    >
      <div className="practice-question-heading">
        <h3>
          Câu {question.displayNumber}
          {question.partNumber ? ` · Part ${question.partNumber}` : ""}
        </h3>
        <div className="practice-question-badges">
          {!review && onToggleFlag && (
            <button
              type="button"
              className={`exam-flag-btn ${flagged ? "flagged" : ""}`}
              aria-pressed={flagged}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFlag(question.snapshotId);
              }}
            >
              {flagged ? "★ Đã gắn cờ" : "☆ Gắn cờ"}
            </button>
          )}
          {review && (
            <strong
              className={
                review.answer.isCorrect ? "practice-correct" : "practice-wrong"
              }
            >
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
      {question.prompt && <p className="practice-prompt">{question.prompt}</p>}
      {question.blankKey && (
        <p>
          Chọn đáp án cho chỗ trống <strong>{question.blankKey}</strong>.
        </p>
      )}
      {question.insertSentence && (
        <blockquote className="practice-insert-sentence">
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
        className={`practice-options ${question.options.every((option) => !option.body?.trim() || option.body.trim() === `Phương án ${option.label}`) ? "practice-options-compact" : ""}`}
        disabled={disabled || Boolean(review)}
      >
        <legend className="sr-only">Đáp án câu {question.displayNumber}</legend>
        {question.options.map((option) => (
          <label
            key={option.optionId}
            className={`practice-option ${selected === option.optionId ? "selected" : ""} ${review?.review.correctOptionId === option.optionId ? "correct" : ""} ${review && selected === option.optionId && !review.answer.isCorrect ? "wrong" : ""}`}
          >
            <input
              type="radio"
              name={`answer-${question.snapshotId}`}
              checked={selected === option.optionId}
              value={option.optionId}
              onChange={() => {
                onFocusQuestion?.(question.snapshotId);
                onSelect?.(question.snapshotId, option.optionId);
              }}
            />
            <strong>{option.label}</strong>
            {option.body?.trim() &&
              option.body.trim() !== `Phương án ${option.label}` && (
                <span>{option.body}</span>
              )}
            {review?.review.correctOptionId === option.optionId && (
              <small>Đáp án đúng</small>
            )}
          </label>
        ))}
      </fieldset>
      {!review && (
        <button
          type="button"
          className="btn-ghost btn-sm"
          disabled={disabled || selected === null}
          onClick={() => onSelect?.(question.snapshotId, null)}
        >
          Bỏ lựa chọn
        </button>
      )}
      {review && (
        <div className="practice-explanation">
          <h4>Đáp án đúng: {review.review.correctOptionLabel}</h4>
          {formatExplanation(review.review.explanation).map((block, i) => (
            <p key={i}>{block}</p>
          ))}
          {review.review.promptTranscript && (() => {
            const speaker = formatSpeakerLabel(
              review.review.promptTranscript.speaker
            );
            return (
              <p>
                <strong>
                  Câu hỏi nghe{speaker ? ` · ${speaker}` : ""}:{" "}
                </strong>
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
        review
          ? (q as ReviewQuestion).answer.selectedOptionId
          : (selected[q.snapshotId] ?? null)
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
    return (
      <div className="exam-single-unit">{unit.questions.map(renderCard)}</div>
    );
  }

  return (
    <section
      className="practice-group practice-group-split"
      aria-label={unit.group.title ?? `Nhóm Part ${unit.group.partNumber}`}
    >
      <div className="practice-group-material exam-stimulus-pane">
        <h2>
          {unit.group.title ??
            `Part ${unit.group.partNumber} · Nhóm ${unit.group.ordinal}`}
        </h2>
        {unit.group.speakerCount && <p>{unit.group.speakerCount} người nói</p>}
        <Materials
          materials={unit.group.materials}
          scope={unit.group.groupSnapshotId}
        />
        {review && (
          <Materials
            materials={unit.group.reviewMaterials ?? []}
            scope={unit.group.groupSnapshotId}
            review
          />
        )}
      </div>
      <div className="exam-questions-pane">
        {unit.questions.map(renderCard)}
      </div>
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
    <div className="practice-question-list">
      {questions.map((q) => {
        const group = q.groupSnapshotId
          ? grouped.get(q.groupSnapshotId)
          : undefined;
        if (!group) {
          return (
            <ExamUnitView
              key={q.snapshotId}
              unit={{
                id: q.snapshotId,
                partNumber: q.partNumber,
                questions: [q],
              }}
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
              questions: questions.filter(
                (item) => item.groupSnapshotId === group.groupSnapshotId
              ),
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

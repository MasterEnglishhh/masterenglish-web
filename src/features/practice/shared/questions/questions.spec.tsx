import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnswerSheet } from "../../attempt/components/answer-sheet";
import { ExamHeader } from "../../attempt/components/exam-header";
import type { Question, ReviewQuestion } from "../model/practice.model";
import { QuestionCard } from "./questions";
import { Questions } from "./question-list";

vi.mock("../materials/materials", () => ({
  Materials: () => null,
  materialId: (scope: string, key: string) => `${scope}-${key}`,
}));

vi.mock("../materials/material-references", () => ({
  MaterialReferences: () => null,
}));

describe("QuestionCard, Questions, ExamHeader & AnswerSheet invariants", () => {
  it("answers omit empty and placeholder bodies but preserve real content", () => {
    const question: Question = {
      snapshotId: "q",
      ordinal: 1,
      displayNumber: 1,
      groupSnapshotId: null,
      partNumber: null,
      questionKind: "STANDARD",
      optionDisplay: "TEXT",
      prompt: null,
      blankKey: null,
      insertSentence: null,
      materials: [],
      refs: [],
      options: [
        { optionId: "a", label: "A", body: null },
        { optionId: "b", label: "B", body: "Phương án B" },
      ],
    };

    const { container, rerender } = render(
      <QuestionCard question={question} selected={null} />
    );
    const fieldset = container.querySelector("fieldset");
    expect(fieldset).toHaveAttribute("data-compact", "true");
    assert.doesNotMatch(container.textContent ?? "", /Phương án/);

    const withRealBody: Question = {
      ...question,
      options: [
        { optionId: "a", label: "A", body: null },
        { optionId: "b", label: "B", body: "A man is opening a door." },
      ],
    };
    rerender(<QuestionCard question={withRealBody} selected={null} />);
    expect(screen.getByText("A man is opening a door.")).toBeInTheDocument();
    expect(fieldset).not.toHaveAttribute("data-compact");
  });

  it("selected and correct options retain distinct state attributes and token styles without glass-card", () => {
    const reviewQuestion: ReviewQuestion = {
      snapshotId: "q",
      ordinal: 1,
      displayNumber: 1,
      groupSnapshotId: null,
      partNumber: null,
      questionKind: "STANDARD",
      optionDisplay: "TEXT",
      prompt: "At 9 AM",
      blankKey: null,
      insertSentence: null,
      refs: [],
      materials: [],
      options: [{ optionId: "a", label: "A", body: "at" }],
      answer: { selectedOptionId: "a", isCorrect: true },
      review: {
        correctOptionId: "a",
        correctOptionLabel: "A",
        explanation: null,
        promptTranscript: null,
        optionTranscripts: [],
        evidence: [],
      },
    };

    const { container } = render(
      <Questions groups={[]} questions={[reviewQuestion]} review />
    );
    const label = container.querySelector("label");
    expect(label).toHaveAttribute("data-selected", "true");
    expect(label).toHaveAttribute("data-correct", "true");
    expect(label?.className).toMatch(/\bborder-success\b/);

    const article = container.querySelector("article");
    assert.ok(article);
    expect(article.className).not.toMatch(/\bglass-card\b/);
    expect(article.className).toContain("bg-[var(--glass-bg-solid)]");
    expect(article.className).toContain("[content-visibility:auto]");

    const statusBadge = screen.getByText("Trả lời đúng");
    expect(statusBadge.className).toMatch(/\btext-success\b/);

    const source = readFileSync(
      path.join(
        process.cwd(),
        "src/features/practice/shared/questions/questions.tsx"
      ),
      "utf8"
    );
    assert.doesNotMatch(source, /\bglass-card\b/);
    assert.doesNotMatch(source, /#237649|#a23736/i);
    assert.match(source, /\btext-success\b/);
    assert.match(source, /\btext-danger\b/);
  });

  it("answer sheet toggle exposes state and closed sheet is hidden", () => {
    const headerProps = {
      category: "TOEIC",
      answered: 0,
      totalCount: 200,
      saveStatus: "Đã lưu",
      remaining: null,
      locked: false,
      submitting: false,
      canSubmit: true,
      activePart: 1,
      parts: [],
      flaggedCount: 0,
      onSelectPart: () => {},
      onToggleSheet: () => {},
      onSubmitClick: () => {},
    };
    const { container: headerBox, rerender: rerenderHeader } = render(
      <ExamHeader {...headerProps} sheetOpen />
    );
    expect(
      screen.getByRole("button", { name: "Ẩn phiếu trả lời" })
    ).toHaveAttribute("aria-expanded", "true");
    rerenderHeader(<ExamHeader {...headerProps} sheetOpen={false} />);
    expect(
      screen.getByRole("button", { name: "Hiện phiếu trả lời" })
    ).toHaveAttribute("aria-expanded", "false");
    assert.ok(headerBox);

    const sheetProps = {
      questions: [],
      selected: {},
      flagged: new Set<string>(),
      activeQuestionIds: new Set<string>(),
      onClose: () => {},
      onJumpToQuestion: () => {},
    };
    const { container: sheetBox, rerender: rerenderSheet } = render(
      <AnswerSheet {...sheetProps} open={false} />
    );
    const asideClosed = sheetBox.querySelector("aside");
    expect(asideClosed).toHaveAttribute("hidden");
    expect(asideClosed?.className).toMatch(/\bhidden\b/);

    rerenderSheet(<AnswerSheet {...sheetProps} open />);
    const asideOpen = sheetBox.querySelector("aside");
    expect(asideOpen).not.toHaveAttribute("hidden");
    expect(asideOpen?.className).not.toMatch(/\bhidden\b/);
  });
});

import assert from "node:assert/strict";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  AttemptResult,
  ReviewQuestion,
} from "../shared/model/practice.model";
import { AiExplain } from "./ai-explain";
import { AttemptReview } from "./attempt-review";

vi.mock("../shared/questions/question-list", () => ({
  Questions: ({ questions }: { questions: ReviewQuestion[] }) => (
    <div>
      {questions.map((q) => (
        <article key={q.snapshotId}>
          <p>{q.prompt}</p>
          <p>{q.review.explanation}</p>
        </article>
      ))}
    </div>
  ),
}));

const ATTEMPT = "e5000000-0120-4000-8000-000000000001";
const SNAPSHOT = "e5000000-0121-4000-8000-000000000001";
const QUESTION: ReviewQuestion = {
  snapshotId: SNAPSHOT,
  ordinal: 1,
  displayNumber: 1,
  groupSnapshotId: null,
  partNumber: null,
  questionKind: "MULTIPLE_CHOICE",
  optionDisplay: "TEXT",
  prompt: "Each of the students ___ ready.",
  blankKey: null,
  insertSentence: null,
  refs: [],
  materials: [],
  options: [
    {
      optionId: "e5000000-0123-4000-8000-000000000001",
      label: "A",
      body: "are",
    },
    {
      optionId: "e5000000-0124-4000-8000-000000000002",
      label: "B",
      body: "is",
    },
  ],
  answer: {
    selectedOptionId: "e5000000-0123-4000-8000-000000000001",
    isCorrect: false,
  },
  review: {
    correctOptionId: "e5000000-0124-4000-8000-000000000002",
    correctOptionLabel: "B",
    explanation: "Subject Each takes singular verb is.",
    evidence: [],
    optionTranscripts: [],
    promptTranscript: null,
  },
};

function stubAiStatus(payload: {
  enabled: boolean;
  remainingRequests: number;
  dailyRequestLimit: number;
}) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
}

describe("AiExplain & AttemptReview AI integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AiExplain ẩn hoàn toàn khi AI Tutor đang tắt", async () => {
    stubAiStatus({
      enabled: false,
      remainingRequests: 0,
      dailyRequestLimit: 5,
    });
    const { container } = render(
      <AiExplain attemptId={ATTEMPT} questions={[QUESTION]} />
    );
    await Promise.resolve();
    assert.equal(container.innerHTML, "");
  });

  it("AiExplain hiện khung hỏi khi AI Tutor đã bật và ghi số lượt còn lại", async () => {
    stubAiStatus({ enabled: true, remainingRequests: 3, dailyRequestLimit: 5 });
    render(<AiExplain attemptId={ATTEMPT} questions={[QUESTION]} />);
    expect(
      await screen.findByText(/Hỏi AI Tutor về một câu đã nộp/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Còn 3\/5 lượt hôm nay/)).toBeInTheDocument();
  });

  it("AiExplain cập nhật số lượt còn lại sau mỗi lần hỏi", async () => {
    let remaining = 3;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const path = String(input);
      if (path.endsWith("/auth/csrf")) {
        return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf" });
      }
      if (path.endsWith("/ai/explain-question")) {
        remaining -= 1;
        return Response.json({
          id: ATTEMPT,
          status: "FAILED",
          answer: null,
          errorCode: "AI_PROVIDER_UNAVAILABLE",
          relatedLessons: [],
          relatedDecks: [],
        });
      }
      return Response.json({
        enabled: true,
        remainingRequests: remaining,
        dailyRequestLimit: 5,
      });
    });

    render(<AiExplain attemptId={ATTEMPT} questions={[QUESTION]} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Vì sao đáp án đúng?" })
    );
    expect(
      await screen.findByText(/Còn 2\/5 lượt hôm nay/)
    ).toBeInTheDocument();
  });

  it("AiExplain hiển thị thông báo tiếng Việt cho AI_PROVIDER_RATE_LIMITED, không retry và giữ nguyên câu hỏi/đáp án", async () => {
    let explainCalls = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const path = String(input);
      if (path.endsWith("/auth/csrf")) {
        return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf" });
      }
      if (path.endsWith("/ai/explain-question")) {
        explainCalls += 1;
        return Response.json({
          id: ATTEMPT,
          status: "FAILED",
          answer: null,
          errorCode: "AI_PROVIDER_RATE_LIMITED",
          relatedLessons: [],
          relatedDecks: [],
        });
      }
      return Response.json({
        enabled: true,
        remainingRequests: 9,
        dailyRequestLimit: 10,
      });
    });

    const attempt: AttemptResult = {
      id: ATTEMPT,
      category: "GRAMMAR",
      attemptMode: "PRACTICE",
      status: "SUBMITTED",
      source: { type: "GRAMMAR_TOPIC", practiceSetId: null, topicIds: [] },
      result: {
        totalCount: 1,
        correctCount: 0,
        wrongCount: 1,
        unansweredCount: 0,
        accuracyPercent: 0,
        listeningCorrect: null,
        readingCorrect: null,
        partBreakdown: [],
        submittedAt: "2026-12-05T16:00:00Z",
        effectiveFinishedAt: "2026-12-05T16:00:00Z",
        submitReason: "MANUAL",
        durationSeconds: 30,
      },
      groups: [],
      questions: [QUESTION],
    };

    render(<AttemptReview attempt={attempt} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Xem điểm & đáp án chi tiết" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Vì sao tôi sai?" })
    );

    expect(
      await screen.findByText(
        /Chưa thể tạo giải thích AI\. Dịch vụ AI đang nhận quá nhiều yêu cầu\. Vui lòng thử lại sau ít phút\./
      )
    ).toBeInTheDocument();
    assert.equal(explainCalls, 1);
    expect(
      screen.getByText(
        /Lời giải chuẩn vẫn hiển thị trong phần đánh giá bên dưới\./
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Each of the students ___ ready\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Subject Each takes singular verb is\./)
    ).toBeInTheDocument();
  });

  it("AiExplain giữ nguyên thông báo tiếng Việt cho các mã lỗi hiện tại", async () => {
    const cases = [
      ["AI_QUOTA_EXCEEDED", "Bạn đã dùng hết lượt hỏi AI hôm nay."],
      ["AI_DISABLED", "AI Tutor đang tạm tắt."],
      ["AI_PROVIDER_UNAVAILABLE", "Dịch vụ AI đang bận. Hãy thử lại sau."],
      ["AI_PROVIDER_TIMEOUT", "AI phản hồi quá lâu. Hãy thử lại sau."],
      [
        "AI_CONTENT_NOT_ALLOWED",
        "Nội dung của câu này chưa được phép dùng cho AI.",
      ],
      ["AI_CONTEXT_UNAVAILABLE", "Chưa đủ ngữ cảnh để giải thích câu này."],
      ["AI_INVALID_OUTPUT", "AI trả về kết quả không hợp lệ. Hãy thử lại sau."],
    ] as const;

    for (const [code, expected] of cases) {
      let calls = 0;
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        const path = String(input);
        if (path.endsWith("/auth/csrf")) {
          return Response.json({ headerName: "X-XSRF-TOKEN", token: "csrf" });
        }
        if (path.endsWith("/ai/explain-question")) {
          calls += 1;
          return Response.json({
            id: ATTEMPT,
            status: "FAILED",
            answer: null,
            errorCode: code,
            relatedLessons: [],
            relatedDecks: [],
          });
        }
        return Response.json({
          enabled: true,
          remainingRequests: 3,
          dailyRequestLimit: 5,
        });
      });

      const view = render(
        <AiExplain attemptId={ATTEMPT} questions={[QUESTION]} />
      );
      fireEvent.click(
        await screen.findByRole("button", { name: "Vì sao đáp án đúng?" })
      );
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(expected);
      });
      assert.equal(calls, 1);
      view.unmount();
      vi.restoreAllMocks();
    }
  });
});

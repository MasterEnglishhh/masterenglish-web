import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadModule } from "./helpers/load-module.mjs";

const ATTEMPT = "e5000000-0120-4000-8000-000000000001";
const SNAPSHOT = "e5000000-0121-4000-8000-000000000001";
const QUESTION = {
  snapshotId: SNAPSHOT,
  displayNumber: 1,
  answer: { selectedOptionId: null, isCorrect: false },
};

/** Thay fetch để `/api/v1/ai/status` trả đúng payload; trả về hàm khôi phục. */
function stubAiStatus(payload) {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify(payload), { status: 200 });
  return () => {
    globalThis.fetch = original;
  };
}

/** Mount và chờ effect tải trạng thái AI xong. */
async function mount(t, element) {
  let renderer;
  await act(async () => {
    renderer = create(element);
  });
  t.after(() => act(async () => renderer.unmount()));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return renderer;
}

const collectText = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  return collectText(node.children);
};

test("AiExplain ẩn hoàn toàn khi AI Tutor đang tắt", async (t) => {
  const restore = stubAiStatus({
    enabled: false,
    remainingRequests: 0,
    dailyRequestLimit: 5,
  });
  t.after(restore);
  const { AiExplain } = loadModule(
    "src/features/practice/components/ai-explain.tsx"
  );
  const renderer = await mount(
    t,
    React.createElement(AiExplain, {
      attemptId: ATTEMPT,
      questions: [QUESTION],
    })
  );
  assert.equal(renderer.toJSON(), null);
});

test("AiExplain hiện khung hỏi khi AI Tutor đã bật và ghi số lượt còn lại", async (t) => {
  const restore = stubAiStatus({
    enabled: true,
    remainingRequests: 3,
    dailyRequestLimit: 5,
  });
  t.after(restore);
  const { AiExplain } = loadModule(
    "src/features/practice/components/ai-explain.tsx"
  );
  const renderer = await mount(
    t,
    React.createElement(AiExplain, {
      attemptId: ATTEMPT,
      questions: [QUESTION],
    })
  );
  const text = collectText(renderer.toJSON());
  assert.match(text, /Hỏi AI Tutor về một câu đã nộp/);
  assert.match(text, /Còn 3\/5 lượt hôm nay/);
});

test("AiTutorPreview khi AI đã bật dẫn sang kết quả luyện tập", async (t) => {
  const restore = stubAiStatus({
    enabled: true,
    remainingRequests: 5,
    dailyRequestLimit: 5,
  });
  t.after(restore);
  const { AiTutorPreview } = loadModule(
    "src/features/learning/components/ai-tutor-preview.tsx"
  );
  const renderer = await mount(t, React.createElement(AiTutorPreview));
  const text = collectText(renderer.toJSON());
  assert.match(text, /AI Tutor đã sẵn sàng/);
  assert.match(text, /Mở kết quả luyện tập/);
  assert.doesNotMatch(text, /Chưa có câu đã nộp/);
  assert.doesNotMatch(text, /Sắp ra mắt/);
});

test("AiTutorPreview khi AI tắt giữ nguyên bản giới thiệu", async (t) => {
  const restore = stubAiStatus({
    enabled: false,
    remainingRequests: 0,
    dailyRequestLimit: 5,
  });
  t.after(restore);
  const { AiTutorPreview } = loadModule(
    "src/features/learning/components/ai-tutor-preview.tsx"
  );
  const renderer = await mount(t, React.createElement(AiTutorPreview));
  const text = collectText(renderer.toJSON());
  assert.match(text, /Chưa có câu đã nộp để hỏi AI Tutor/);
  assert.match(text, /Mở khu luyện TOEIC/);
  assert.match(text, /Sắp ra mắt/);
  assert.doesNotMatch(text, /AI Tutor đã sẵn sàng/);
});

test("AiExplain cập nhật số lượt còn lại sau mỗi lần hỏi", async (t) => {
  let remaining = 3;
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url) => {
    const path = String(url);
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
  };
  const { AiExplain } = loadModule(
    "src/features/practice/components/ai-explain.tsx"
  );
  const renderer = await mount(
    t,
    React.createElement(AiExplain, {
      attemptId: ATTEMPT,
      questions: [QUESTION],
    })
  );
  const button = renderer.root
    .findAll((node) => node.type === "button")
    .find((node) => node.props.children === "Vì sao đáp án đúng?");
  await act(async () => {
    button.props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  assert.match(collectText(renderer.toJSON()), /Còn 2\/5 lượt hôm nay/);
});

test("AiExplain hiển thị thông báo tiếng Việt cho AI_PROVIDER_RATE_LIMITED, không retry và giữ nguyên câu hỏi/đáp án", async (t) => {
  let explainCalls = 0;
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url) => {
    const path = String(url);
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
  };
  const { AttemptReview } = loadModule(
    "src/features/practice/components/attempt-review.tsx"
  );
  const optA = "e5000000-0123-4000-8000-000000000001";
  const optB = "e5000000-0124-4000-8000-000000000002";
  const attempt = {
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
    questions: [
      {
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
          { optionId: optA, label: "A", body: "are" },
          { optionId: optB, label: "B", body: "is" },
        ],
        answer: { selectedOptionId: optA, isCorrect: false },
        review: {
          correctOptionId: optB,
          correctOptionLabel: "B",
          explanation: "Subject Each takes singular verb is.",
          evidence: [],
          optionTranscripts: [],
          promptTranscript: null,
        },
      },
    ],
  };

  const renderer = await mount(
    t,
    React.createElement(AttemptReview, { attempt })
  );
  const revealBtn = renderer.root
    .findAll((node) => node.type === "button")
    .find((node) => collectText(node.children).includes("Xem điểm & đáp án chi tiết"));
  assert.ok(revealBtn);
  await act(async () => {
    revealBtn.props.onClick();
  });
  const button = renderer.root
    .findAll((node) => node.type === "button")
    .find((node) => node.props.children === "Vì sao tôi sai?");
  await act(async () => {
    button.props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 30));
  });

  const text = collectText(renderer.toJSON());
  assert.equal(explainCalls, 1);
  assert.match(text, /Chưa thể tạo giải thích AI/);
  assert.match(
    text,
    /Dịch vụ AI đang nhận quá nhiều yêu cầu\. Vui lòng thử lại sau ít phút\./
  );
  assert.match(
    text,
    /Lời giải chuẩn vẫn hiển thị trong phần đánh giá bên dưới\./
  );
  assert.match(text, /Each of the students ___ ready\./);
  assert.match(text, /Subject Each takes singular verb is\./);
});

test("AiExplain giữ nguyên thông báo tiếng Việt cho các mã lỗi hiện tại", async (t) => {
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
  ];
  for (const [code, expected] of cases) {
    let calls = 0;
    const original = globalThis.fetch;
    globalThis.fetch = async (url) => {
      const path = String(url);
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
    };
    try {
      const { AiExplain } = loadModule(
        "src/features/practice/components/ai-explain.tsx"
      );
      const renderer = await mount(
        t,
        React.createElement(AiExplain, {
          attemptId: ATTEMPT,
          questions: [QUESTION],
        })
      );
      const button = renderer.root
        .findAll((node) => node.type === "button")
        .find((node) => node.props.children === "Vì sao đáp án đúng?");
      await act(async () => {
        button.props.onClick();
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      assert.equal(calls, 1);
      assert.ok(collectText(renderer.toJSON()).includes(expected));
    } finally {
      globalThis.fetch = original;
    }
  }
});

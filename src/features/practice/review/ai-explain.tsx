"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReviewQuestion } from "../shared/model/practice.model";
import {
  clearIdempotencyKey,
  explainQuestion,
  fetchAiRequest,
  fetchAiStatus,
  idempotencyKeyFor,
  pollAiRequest,
  sendAiFeedback,
  type AiIntent,
  type AiStatus,
  type ExplainBody,
  type TutorAnswer,
  type TutorResult,
} from "./ai.api";

const INTENTS: { intent: AiIntent; label: string }[] = [
  { intent: "EXPLAIN_MISTAKE", label: "Vì sao tôi sai?" },
  { intent: "EXPLAIN_CORRECT", label: "Vì sao đáp án đúng?" },
  { intent: "EXPLAIN_OPTIONS", label: "Phân tích các lựa chọn" },
  { intent: "EXPLAIN_CONCEPT", label: "Khái niệm liên quan" },
];

const ERROR_TEXT: Record<string, string> = {
  AI_QUOTA_EXCEEDED: "Bạn đã dùng hết lượt hỏi AI hôm nay.",
  AI_DISABLED: "AI Tutor đang tạm tắt.",
  AI_PROVIDER_UNAVAILABLE: "Dịch vụ AI đang bận. Hãy thử lại sau.",
  AI_PROVIDER_RATE_LIMITED:
    "Chưa thể tạo giải thích AI. Dịch vụ AI đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.",
  AI_PROVIDER_TIMEOUT: "AI phản hồi quá lâu. Hãy thử lại sau.",
  AI_CONTENT_NOT_ALLOWED: "Nội dung của câu này chưa được phép dùng cho AI.",
  AI_CONTEXT_UNAVAILABLE: "Chưa đủ ngữ cảnh để giải thích câu này.",
  AI_INVALID_OUTPUT: "AI trả về kết quả không hợp lệ. Hãy thử lại sau.",
};
const aiErrorText = (code: string | null | undefined) =>
  (code && ERROR_TEXT[code]) || "Chưa lấy được giải thích từ AI.";

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "polling"; id: string }
  | { kind: "pending"; id: string }
  | { kind: "done"; result: TutorResult }
  | { kind: "error"; message: string };

const isPendingResult = (result: TutorResult) =>
  result.status === "RESERVED" || result.status === "PROCESSING";

function finish(result: TutorResult): Phase {
  return result.status === "SUCCEEDED" && result.answer
    ? { kind: "done", result }
    : { kind: "error", message: aiErrorText(result.errorCode) };
}

function AnswerBlock({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div>
      <h4 className="m-0 font-black">{title}</h4>
      <p>{text}</p>
    </div>
  );
}

function AnswerView({
  result,
  answer,
}: {
  result: TutorResult;
  answer: TutorAnswer;
}) {
  const [note, setNote] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function feedback(helpful: boolean) {
    if (sending || submitted) return;
    setSending(true);
    try {
      const res = await sendAiFeedback({ requestId: result.id, helpful });
      if (res.ok) {
        setSubmitted(true);
        setNote("Cảm ơn phản hồi của bạn.");
      } else {
        setNote("Chưa gửi được phản hồi.");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-3.5">
      <AnswerBlock title="Tóm tắt" text={answer.summary} />
      <AnswerBlock title="Vì sao bạn sai" text={answer.mistakeAnalysis} />
      <AnswerBlock
        title="Vì sao đáp án đúng"
        text={answer.correctAnswerReason}
      />
      {answer.optionAnalysis.length > 0 && (
        <>
          <h4 className="m-0 font-black">Các lựa chọn</h4>
          <ul className="m-0 list-disc pl-5">
            {answer.optionAnalysis.map((o, i) => (
              <li key={`${o.label}-${i}`}>
                <strong>{o.label}:</strong> {o.reason}
              </li>
            ))}
          </ul>
        </>
      )}
      {answer.keyConcepts.length > 0 && (
        <>
          <h4 className="m-0 font-black">Khái niệm</h4>
          <ul className="m-0 list-disc pl-5">
            {answer.keyConcepts.map((c, i) => (
              <li key={`${c.name}-${i}`}>
                <strong>{c.name}</strong>: {c.explanation}
                {c.example ? <em> Ví dụ: {c.example}</em> : null}
              </li>
            ))}
          </ul>
        </>
      )}
      <AnswerBlock title="Mẹo học" text={answer.learningTip} />
      {answer.limitations.length > 0 && (
        <p>Giới hạn: {answer.limitations.join("; ")}</p>
      )}
      {result.relatedLessons.length > 0 && (
        <p>
          Bài liên quan: {result.relatedLessons.map((r) => r.title).join(", ")}
        </p>
      )}
      {result.relatedDecks.length > 0 && (
        <p>
          Bộ thẻ liên quan: {result.relatedDecks.map((r) => r.title).join(", ")}
        </p>
      )}
      <div className="mt-0 mb-2 flex flex-wrap items-center gap-3">
        <span>Giải thích này có hữu ích không?</span>
        <Button
          type="button"
          variant="ghost"
          disabled={sending || submitted}
          onClick={() => void feedback(true)}
        >
          Hữu ích
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={sending || submitted}
          onClick={() => void feedback(false)}
        >
          Chưa hữu ích
        </Button>
        {note && <span role="status">{note}</span>}
      </div>
    </div>
  );
}

export function AiExplain({
  attemptId,
  questions,
}: {
  attemptId: string;
  questions: ReviewQuestion[];
}) {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [selected, setSelected] = useState(
    () =>
      (questions.find((q) => !q.answer.isCorrect) ?? questions[0])
        ?.snapshotId ?? ""
  );
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const controller = useRef<AbortController | null>(null);
  const lastBody = useRef<ExplainBody | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAiStatus().then((res) => {
      if (active && res.ok) setStatus(res.data);
    });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, []);

  if (!status?.enabled || questions.length === 0) return null;

  const current = questions.find((q) => q.snapshotId === selected);
  const busy = phase.kind === "loading" || phase.kind === "polling";

  async function poll(id: string, ctrl: AbortController) {
    setPhase({ kind: "polling", id });
    try {
      const outcome = await pollAiRequest(id, ctrl.signal);
      if (ctrl.signal.aborted) return;
      if (outcome === null) setPhase({ kind: "pending", id });
      else if (!outcome.ok) {
        if (lastBody.current) clearIdempotencyKey(lastBody.current);
        setPhase({ kind: "error", message: aiErrorText(outcome.error.code) });
      } else {
        if (outcome.data.status === "FAILED" && lastBody.current) {
          clearIdempotencyKey(lastBody.current);
        }
        setPhase(finish(outcome.data));
      }
    } catch {
      // Hủy do đổi câu hoặc rời trang; không hiển thị lỗi.
    }
  }

  // Mỗi lần hỏi trừ một lượt; chỉ nhận khi AI còn bật để không mất câu trả lời đang hiển thị.
  async function refreshStatus() {
    const res = await fetchAiStatus();
    if (res.ok && res.data.enabled) setStatus(res.data);
  }

  async function ask(intent: AiIntent) {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const body: ExplainBody = {
      attemptId,
      snapshotId: selected,
      intent,
      language: "vi",
    };
    lastBody.current = body;
    setPhase({ kind: "loading" });
    const res = await explainQuestion(body, idempotencyKeyFor(body));
    void refreshStatus();
    if (ctrl.signal.aborted) return;
    if (!res.ok) {
      return setPhase({ kind: "error", message: aiErrorText(res.error.code) });
    }
    if (!isPendingResult(res.data)) return setPhase(finish(res.data));
    await poll(res.data.id, ctrl);
  }

  async function recheck(id: string) {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setPhase({ kind: "loading" });
    const res = await fetchAiRequest(id, ctrl.signal);
    if (ctrl.signal.aborted) return;
    if (!res.ok) {
      if (lastBody.current) clearIdempotencyKey(lastBody.current);
      return setPhase({ kind: "error", message: aiErrorText(res.error.code) });
    }
    if (isPendingResult(res.data)) return setPhase({ kind: "pending", id });
    if (res.data.status === "FAILED" && lastBody.current) {
      clearIdempotencyKey(lastBody.current);
    }
    setPhase(finish(res.data));
  }

  return (
    <details className="glass-card rounded-card-lg my-5 px-6 py-3 leading-relaxed">
      <summary className="cursor-pointer py-2.5 font-black">
        Hỏi AI Tutor về một câu đã nộp
      </summary>
      <p>
        Còn {status.remainingRequests}/{status.dailyRequestLimit} lượt hôm nay.
      </p>
      <label className="my-3 block max-w-[360px]">
        <span className="text-ink mb-1.5 block text-[13px] font-bold">
          Câu hỏi
        </span>
        <select
          className="rounded-control border-line text-ink min-h-11 w-full border bg-white/95 px-3.5 py-2 text-sm"
          value={selected}
          onChange={(e) => {
            controller.current?.abort();
            setSelected(e.target.value);
            setPhase({ kind: "idle" });
          }}
        >
          {questions.map((q) => (
            <option key={q.snapshotId} value={q.snapshotId}>
              Câu {q.displayNumber} · {q.answer.isCorrect ? "Đúng" : "Sai"}
            </option>
          ))}
        </select>
      </label>
      <div className="my-5 flex flex-wrap gap-3">
        {INTENTS.filter(
          (i) => i.intent !== "EXPLAIN_MISTAKE" || !current?.answer.isCorrect
        ).map((i) => (
          <Button
            key={i.intent}
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => void ask(i.intent)}
          >
            {i.label}
          </Button>
        ))}
      </div>

      {(phase.kind === "loading" || phase.kind === "polling") && (
        <p role="status">AI đang soạn giải thích...</p>
      )}
      {phase.kind === "pending" && (
        <div>
          <p role="status">AI chưa xong. Bạn có thể xem lại sau.</p>
          <Button
            type="button"
            variant="ghost"
            onClick={() => void recheck(phase.id)}
          >
            Xem lại
          </Button>
        </div>
      )}
      {phase.kind === "error" && (
        <div>
          <p role="alert">{phase.message}</p>
          <p>Lời giải chuẩn vẫn hiển thị trong phần đánh giá bên dưới.</p>
        </div>
      )}
      {phase.kind === "done" && phase.result.answer && (
        <AnswerView result={phase.result} answer={phase.result.answer} />
      )}
    </details>
  );
}

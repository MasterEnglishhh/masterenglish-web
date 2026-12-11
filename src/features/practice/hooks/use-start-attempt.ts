"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiErrorMessage } from "@/lib/http/http";
import { isUncertain, startAttempt } from "../lib/practice-client";
import type { StartAttemptInput } from "../types/practice";

export function useStartAttempt() {
  const router = useRouter();
  const mounted = useRef(false);
  const request = useRef<{ body: StartAttemptInput; key: string } | null>(null);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [hasRetry, setHasRetry] = useState(false);
  useEffect(() => {
    mounted.current = true;
    void Promise.resolve().then(() => {
      if (mounted.current && !busy.current && request.current) {
        setPending(false);
        setHasRetry(true);
      }
    });
    return () => {
      mounted.current = false;
    };
  }, []);
  const reset = useCallback(() => {
    if (busy.current) return;
    request.current = null;
    setFailure(null);
    setHasRetry(false);
  }, []);
  async function start(body: StartAttemptInput) {
    if (busy.current) return;
    const sameBody =
      request.current !== null &&
      JSON.stringify(body) === JSON.stringify(request.current.body);
    const current = sameBody
      ? request.current!
      : { body, key: crypto.randomUUID() };
    request.current = current;
    if (!sameBody) setHasRetry(false);
    busy.current = true;
    setPending(true);
    setFailure(null);
    try {
      const result = await startAttempt(current.body, current.key);
      if (!mounted.current) return;
      if (result.ok) {
        request.current = null;
        router.push(
          `/learn/${result.data.status === "SUBMITTED" ? "results" : "practice"}?${result.data.status === "SUBMITTED" && ["GRAMMAR_TOPIC", "MIXED_GRAMMAR"].includes(current.body.source.type) ? "view=grammar&" : ""}attempt=${encodeURIComponent(result.data.id)}`
        );
      } else {
        const code = result.problem?.code;
        setFailure(
          code === "OPEN_ATTEMPT_LIMIT_REACHED"
            ? "Bạn đang có quá nhiều bài chưa nộp. Mở lịch sử để tiếp tục và nộp một bài trước."
            : code === "NO_ELIGIBLE_QUESTIONS"
              ? "Bộ đề chưa có câu hỏi phù hợp. Hãy chọn bộ đề khác."
              : code === "INSUFFICIENT_QUESTIONS"
                ? "Bộ đề hiện chưa đủ câu hỏi để bắt đầu."
                : apiErrorMessage(result)
        );
        if (!isUncertain(result)) request.current = null;
        setHasRetry(Boolean(request.current));
      }
    } catch {
      if (mounted.current) {
        setFailure("Chưa xác nhận được lượt luyện. Hãy thử lại yêu cầu này.");
        setHasRetry(true);
      }
    } finally {
      busy.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return { start, pending, failure, hasRetry, reset };
}

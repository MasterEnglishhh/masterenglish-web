"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { StatusBadge } from "@/components/shared/feedback/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { fetchAiTutorStatus, type AiTutorStatus } from "./ai-status.api";

/**
 * Trang AI Tutor. Phân biệt rõ trạng thái đang tải, lỗi kết nối, AI tắt và AI đang bật.
 */
export function AiTutorPreview() {
  const [status, setStatus] = useState<AiTutorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchAiTutorStatus(controller.signal).then((res) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (res.ok) {
        setStatus(res.data);
        setErrorMessage(null);
      } else {
        setErrorMessage(
          "Không thể kiểm tra trạng thái AI Tutor lúc này. Vui lòng thử lại."
        );
      }
    });
    return () => controller.abort();
  }, [reloadTick]);

  const live = status?.enabled ? status : null;

  return (
    <main className="learning-content inner-page">
      <div className="page-heading">
        <span className="section-kicker">AI TUTOR / HIỂU SÂU CÂU ĐÃ LÀM</span>
        <h1>
          Còn thắc mắc? <em>Cùng tìm lời giải.</em>
        </h1>
        <p>
          Sau khi hoàn thành bài luyện, bạn có thể hỏi thêm về một câu đã nộp và
          đọc lời giải chuẩn ngay tại đó.
        </p>
        {!loading && !errorMessage && !live && <StatusBadge status="soon" />}
      </div>
      {loading ? (
        <EmptyState
          title="Đang kiểm tra trạng thái AI Tutor..."
          kicker="ĐANG TẢI"
          mascot="thinking"
          idSuffix="-tutor-loading"
        >
          Vui lòng chờ trong giây lát.
        </EmptyState>
      ) : errorMessage ? (
        <EmptyState
          title="Chưa tải được trạng thái AI Tutor."
          kicker="LỖI KẾT NỐI"
          mascot="thinking"
          idSuffix="-tutor-error"
          action={
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  setLoading(true);
                  setErrorMessage(null);
                  setReloadTick((t) => t + 1);
                }}
              >
                Thử lại
              </Button>
              <Link
                href="/learn/toeic"
                className={buttonVariants({ variant: "ghost" })}
              >
                Mở khu luyện TOEIC <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          }
        >
          {errorMessage} Trong lúc chờ, bạn có thể luyện các bộ đề TOEIC theo
          từng Part để tạo bài nộp mới.
        </EmptyState>
      ) : live ? (
        <EmptyState
          title="AI Tutor đã sẵn sàng."
          kicker="HỎI VỀ CÂU ĐÃ NỘP"
          mascot="thinking"
          idSuffix="-tutor"
          action={
            <Link
              href="/learn/results"
              className={buttonVariants({ variant: "primary" })}
            >
              Mở kết quả luyện tập <ArrowRight size={18} aria-hidden="true" />
            </Link>
          }
        >
          Mở một bài đã nộp, chọn câu muốn hỏi rồi bấm loại giải thích cần xem.
          Hôm nay còn {live.remainingRequests}/{live.dailyRequestLimit} lượt.
        </EmptyState>
      ) : (
        <EmptyState
          title="Chưa có câu đã nộp để hỏi AI Tutor."
          kicker="SẮP RA MẮT"
          mascot="thinking"
          idSuffix="-tutor-soon"
          action={
            <Link
              href="/learn/toeic"
              className={buttonVariants({ variant: "primary" })}
            >
              Mở khu luyện TOEIC <ArrowRight size={18} aria-hidden="true" />
            </Link>
          }
        >
          Bạn có thể luyện các bộ đề TOEIC theo từng Part trước, sau đó quay lại
          đây để xem lời giải chi tiết cho từng câu.
        </EmptyState>
      )}
    </main>
  );
}

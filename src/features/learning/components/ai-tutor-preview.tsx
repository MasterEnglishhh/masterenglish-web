"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/arrow-icon";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import {
  fetchAiTutorStatus,
  type AiTutorStatus,
} from "../lib/ai-status-client";

/**
 * Trang AI Tutor. Khi AI tắt hoặc chưa tải được trạng thái thì giữ bản giới thiệu;
 * khi đã bật thì dẫn người học tới kết quả luyện tập để hỏi về một câu đã nộp.
 */
export function AiTutorPreview() {
  const [status, setStatus] = useState<AiTutorStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchAiTutorStatus(controller.signal).then((res) => {
      if (res.ok) setStatus(res.data);
    });
    return () => controller.abort();
  }, []);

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
        {!live && <StatusBadge status="soon" />}
      </div>
      {live ? (
        <EmptyState
          title="AI Tutor đã sẵn sàng."
          kicker="HỎI VỀ CÂU ĐÃ NỘP"
          mascot="thinking"
          idSuffix="-tutor"
          action={
            <Link href="/learn/results" className="btn-primary">
              Mở kết quả luyện tập <ArrowIcon />
            </Link>
          }
        >
          Mở một bài đã nộp, chọn câu muốn hỏi rồi bấm loại giải thích cần xem.
          Hôm nay còn {live.remainingRequests}/{live.dailyRequestLimit} lượt.
        </EmptyState>
      ) : (
        <EmptyState
          title="Chưa có câu đã nộp để hỏi AI Tutor."
          kicker="KHÔNG GIAN ĐANG CHỜ DỮ LIỆU"
          mascot="thinking"
          idSuffix="-tutor"
          action={
            <Link href="/learn/toeic" className="btn-primary">
              Mở khu luyện TOEIC <ArrowIcon />
            </Link>
          }
        >
          Tính năng hỏi đáp sau khi nộp bài sẽ mở khi dữ liệu học tập được kết
          nối. Hiện bạn có thể luyện các bộ đề TOEIC theo từng Part.
        </EmptyState>
      )}
    </main>
  );
}

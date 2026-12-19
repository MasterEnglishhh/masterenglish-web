import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiTutorPreview } from "./ai-tutor-preview";

let aiEnabled = false;

vi.mock("./ai-status.api", () => ({
  fetchAiTutorStatus: vi.fn(async () => ({
    ok: true,
    data: {
      enabled: aiEnabled,
      remainingRequests: aiEnabled ? 5 : 0,
      dailyRequestLimit: 5,
    },
  })),
}));

describe("AiTutorPreview", () => {
  beforeEach(() => {
    aiEnabled = false;
  });

  it("AiTutorPreview khi AI tắt giữ nguyên bản giới thiệu và CTA TOEIC", async () => {
    render(<AiTutorPreview />);
    const cta = await screen.findByRole("link", { name: /Mở khu luyện TOEIC/ });
    expect(cta).toHaveAttribute("href", "/learn/toeic");
    expect(document.body).toHaveTextContent(
      /Chưa có câu đã nộp để hỏi AI Tutor/
    );
    expect(document.body).toHaveTextContent(/Sắp ra mắt/);
    expect(document.body).toHaveTextContent(
      /luyện các bộ đề TOEIC theo từng Part/
    );
    expect(document.body).not.toHaveTextContent(/AI Tutor đã sẵn sàng/);
    expect(document.body).not.toHaveTextContent(/Xem bài TOEIC mẫu/);
  });

  it("AiTutorPreview khi AI đã bật dẫn sang kết quả luyện tập", async () => {
    aiEnabled = true;
    render(<AiTutorPreview />);
    const cta = await screen.findByRole("link", {
      name: /Mở kết quả luyện tập/,
    });
    expect(cta).toHaveAttribute("href", "/learn/results");
    expect(document.body).toHaveTextContent(/AI Tutor đã sẵn sàng/);
    expect(document.body).not.toHaveTextContent(/Chưa có câu đã nộp/);
    expect(document.body).not.toHaveTextContent(/Sắp ra mắt/);
  });
});

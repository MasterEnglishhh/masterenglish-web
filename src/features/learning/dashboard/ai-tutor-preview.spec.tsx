import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AiTutorPreview } from "./ai-tutor-preview";

vi.mock("../lib/ai-status-client", () => ({
  fetchAiTutorStatus: vi.fn(async () => ({
    ok: true,
    data: {
      enabled: false,
      remainingRequests: 0,
      dailyRequestLimit: 0,
    },
  })),
}));

describe("AiTutorPreview", () => {
  it("AiTutorPreview uses updated TOEIC practice copy and CTA", async () => {
    render(<AiTutorPreview />);
    const cta = await screen.findByRole("link", { name: /Mở khu luyện TOEIC/ });
    expect(cta).toHaveAttribute("href", "/learn/toeic");
    expect(document.body).toHaveTextContent(/luyện các bộ đề TOEIC theo từng Part/);
    expect(document.body).not.toHaveTextContent(/Xem bài TOEIC mẫu/);
  });
});

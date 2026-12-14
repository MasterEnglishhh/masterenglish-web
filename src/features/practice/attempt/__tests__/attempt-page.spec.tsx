import assert from "node:assert/strict";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PracticePage } from "../attempt-page";

const fetchAttemptMock = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("attempt=not-a-uuid"),
}));

vi.mock("../../shared/api/practice.api", () => ({
  fetchAttempt: (...args: unknown[]) => fetchAttemptMock(...args),
}));

vi.mock("../hooks/use-attempt-session", () => ({
  useAttemptSession: () => ({}),
}));

vi.mock("../hooks/use-practice-navigation", () => ({
  usePracticeNavigation: () => ({}),
}));

vi.mock("../../shared/questions/questions", () => ({
  ExamUnitView: () => null,
}));

describe("PracticePage", () => {
  it("PracticePage blocks invalid ?attempt UUID before fetchAttempt and provides link back to /learn/results", () => {
    render(<PracticePage />);
    assert.equal(fetchAttemptMock.mock.calls.length, 0);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(/Mã bài luyện không hợp lệ/);
    const backLink = screen.getByRole("link", {
      name: "Xem lịch sử bài luyện",
    });
    expect(backLink).toHaveAttribute("href", "/learn/results");
  });
});

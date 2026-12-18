import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResultsPage } from "./results-page";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("category=GRAMMAR"),
  useRouter: () => ({ push: () => {} }),
}));

vi.mock("@/features/vocabulary", () => ({
  ProgressView: () => null,
}));

vi.mock("@/features/practice", () => ({
  AttemptReview: () => null,
  fetchHistory: async () => ({
    ok: true,
    data: {
      items: [],
      page: 0,
      size: 10,
      totalItems: 0,
      totalPages: 0,
      hasNext: false,
    },
  }),
  fetchResults: async () => ({ ok: true, data: {} }),
  fetchStatisticsOverview: async () => ({
    ok: false,
    error: {
      code: "NOT_FOUND",
      message: "Chưa có thống kê.",
      status: 404,
      retryable: false,
    },
  }),
  fetchPartStatistics: async () => ({
    ok: false,
    error: {
      code: "NOT_FOUND",
      message: "Chưa có thống kê.",
      status: 404,
      retryable: false,
    },
  }),
  fetchStatisticsTrends: async () => ({
    ok: false,
    error: {
      code: "NOT_FOUND",
      message: "Chưa có thống kê.",
      status: 404,
      retryable: false,
    },
  }),
  fetchTopicStatistics: async () => ({
    ok: true,
    data: [
      {
        topicId: "12345678-aaaa-4bbb-8ccc-000000000001",
        attemptCount: 2,
        questionCount: 10,
        correctCount: 8,
        accuracyPercent: 80,
        view: "allocation",
      },
      {
        topicId: "abcdef12-aaaa-4bbb-8ccc-000000000002",
        attemptCount: 1,
        questionCount: 5,
        correctCount: 4,
        accuracyPercent: 80,
        view: "allocation",
      },
    ],
  }),
}));

vi.mock("../results.api", () => ({
  fetchGrammarTopicsProgress: async () => ({ ok: true, data: [] }),
}));

describe("ResultsPage GrammarStatistics", () => {
  it("GrammarStatistics renders distinct topic short IDs instead of identical static text", async () => {
    render(<ResultsPage />);
    expect(await screen.findByText("Chủ điểm · 12345678")).toBeInTheDocument();
    expect(screen.getByText("Chủ điểm · abcdef12")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/Xem chủ điểm/);
  });
});

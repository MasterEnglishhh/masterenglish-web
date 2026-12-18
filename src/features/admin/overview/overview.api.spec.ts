import assert from "node:assert/strict";
import { afterEach, describe, it, vi } from "vitest";
import {
  fetchAdminKpis,
  fetchAdminOverviewAnalytics,
  fetchRecentActivities,
} from "./overview.api";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("overview.api", () => {
  it("fetchAdminOverviewAnalytics requests days param and validates payload via Zod", async () => {
    const validAnalytics = {
      periodDays: 7,
      timezone: "Asia/Ho_Chi_Minh",
      users: {
        newUsersInPeriod: 2,
        statusBreakdown: [{ key: "ACTIVE", count: 6 }],
        roleBreakdown: [{ key: "LEARNER", count: 6 }],
        dailyRegistrations: [{ date: "2026-12-07", count: 1 }],
      },
      content: {
        totalActiveItems: 535,
        publishedItems: 530,
        inReviewItems: 0,
        draftItems: 5,
        archivedItems: 0,
        typeBreakdown: [{ key: "WORD", count: 400 }],
        statusBreakdown: [{ key: "PUBLISHED", count: 530 }],
      },
      practice: {
        totalAttempts: 10,
        submittedAttempts: 8,
        inProgressAttempts: 1,
        abandonedAttempts: 1,
        averageAccuracyPercent: 75,
        categoryBreakdown: [
          { category: "TOEIC", submittedCount: 8, accuracyPercent: 75 },
        ],
        dailyAttempts: [
          { date: "2026-12-07", submittedCount: 3, accuracyPercent: 80 },
        ],
      },
    };

    const urls: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      urls.push(String(input));
      return Response.json(validAnalytics);
    });

    const res = await fetchAdminOverviewAnalytics(7);
    assert.equal(urls[0], "/api/v1/admin/overview/analytics?days=7");
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.periodDays, 7);
      assert.equal(res.data.practice.averageAccuracyPercent, 75);
    }

    globalThis.fetch = vi.fn(async () =>
      Response.json({
        ...validAnalytics,
        practice: { ...validAnalytics.practice, submittedAttempts: -1 },
      })
    );
    const invalid = await fetchAdminOverviewAnalytics(14);
    assert.equal(invalid.ok, false);
    if (!invalid.ok) assert.equal(invalid.error.code, "INVALID_RESPONSE");
  });

  it("fetchAdminKpis and fetchRecentActivities validate responses with ApiResult", async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/kpis")) {
        return Response.json([
          { id: "users", title: "Người dùng", value: "120", iconName: "users" },
        ]);
      }
      return Response.json([
        {
          id: "a1",
          actorEmail: "admin@example.com",
          actorName: "Admin",
          action: "USER_LOCKED",
          target: "USER",
          module: "IDENTITY",
          timestamp: "2026-12-10T00:00:00Z",
          status: "SUCCESS",
        },
      ]);
    });

    const kpis = await fetchAdminKpis();
    assert.equal(kpis.ok, true);
    if (kpis.ok) assert.equal(kpis.data[0].id, "users");

    const activities = await fetchRecentActivities(5);
    assert.equal(activities.ok, true);
    if (activities.ok) assert.equal(activities.data[0].action, "USER_LOCKED");
  });
});

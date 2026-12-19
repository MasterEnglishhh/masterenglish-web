import assert from "node:assert/strict";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { ReminderRule } from "../shared/notifications.model";
import { AdminNotifications } from "./admin-notifications";
import { ReminderRules } from "./reminder-rules";

const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });

const rule: ReminderRule = {
  id: "e9970000-0001-4000-8000-000000000001",
  code: "DAILY_GOAL",
  enabled: true,
  minimumGapMinutes: 60,
  createdAt: "2026-11-28T00:00:00Z",
};

let authRoles = ["SYSTEM_ADMIN"];
let deliveriesHandler: () => Promise<ApiResult<unknown>>;
let rulesHandler: () => Promise<ApiResult<ReminderRule[]>>;
let ruleHandler: (id: string) => Promise<ApiResult<ReminderRule>>;
let updateRuleHandler: (
  id: string,
  body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">
) => Promise<ApiResult<ReminderRule>>;

vi.mock("@/features/auth", () => ({
  useAuthSession: () => ({
    user: { id: "admin-1", roles: authRoles },
    isLoading: false,
    error: null,
    refreshSession: () => {},
  }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({ children, ...props }: { children: ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}));

vi.mock("../shared/notifications.api", () => ({
  fetchAdminDeliveries: () => deliveriesHandler(),
  fetchAdminReminderHistory: async () =>
    ok({
      items: [],
      page: 0,
      size: 20,
      totalItems: 0,
      totalPages: 0,
      hasNext: false,
    }),
  fetchReminderRules: () => rulesHandler(),
  fetchReminderRule: (id: string) => ruleHandler(id),
  updateReminderRule: (
    id: string,
    body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">
  ) => updateRuleHandler(id, body),
  fetchQuotaPolicy: async () =>
    ok({
      userDailyEmailLimit: 5,
      userDailyInAppLimit: 20,
      globalDailyEmailLimit: 1000,
    }),
  fetchQuotaUsage: async () =>
    ok({ utcDay: "2026-11-28", inAppCreated: 0, emailDispatches: 0 }),
  updateQuotaPolicy: async (policy: unknown) => ok(policy),
  findUserIdByEmail: async () => ok(null),
  fetchUserEmail: async () => ok({ id: "u1", email: "user@example.test" }),
}));

describe("Admin notifications", () => {
  beforeEach(() => {
    authRoles = ["SYSTEM_ADMIN"];
    deliveriesHandler = async () =>
      ok({
        items: [],
        page: 0,
        size: 20,
        totalItems: 0,
        totalPages: 0,
        hasNext: false,
      });
    rulesHandler = async () => ok([rule]);
    ruleHandler = async () => ok(rule);
    updateRuleHandler = async (_id, body) => ok({ ...rule, ...body });
  });

  it("content admins cannot mount notification monitoring or start its API requests", async () => {
    let calls = 0;
    authRoles = ["CONTENT_ADMIN"];
    deliveriesHandler = () => {
      calls += 1;
      return Promise.resolve(ok({ items: [] }));
    };

    const { container } = render(<AdminNotifications />);
    await waitFor(() =>
      assert.match(container.textContent ?? "", /SYSTEM_ADMIN/)
    );
    assert.equal(calls, 0);
  });

  it("reminder rule rejects gaps outside backend bounds and only applies confirmed updates", async () => {
    const sent: Array<{
      id: string;
      body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">;
    }> = [];
    const opened: string[] = [];

    ruleHandler = async (id) => {
      opened.push(id);
      return ok({ ...rule, minimumGapMinutes: 45 });
    };
    updateRuleHandler = async (id, body) => {
      sent.push({ id, body });
      return ok({ ...rule, ...body });
    };

    const { container } = render(<ReminderRules />);
    const editButton = await waitFor(() =>
      screen.getByRole("button", { name: /^Chỉnh sửa/ })
    );
    await act(async () => {
      fireEvent.click(editButton);
    });

    await waitFor(() =>
      assert.ok(container.querySelector('input[name="minimumGapMinutes"]'))
    );
    assert.deepEqual(opened, [rule.id]);

    const gapInput = container.querySelector(
      'input[name="minimumGapMinutes"]'
    ) as HTMLInputElement;
    assert.equal(gapInput.value, "45");

    fireEvent.change(gapInput, { target: { value: "43201" } });
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    assert.equal(sent.length, 0);
    assert.ok(screen.getAllByRole("alert").length > 0);

    fireEvent.change(gapInput, { target: { value: "90" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /Bật quy tắc/ }));
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });

    assert.deepEqual(sent, [
      { id: rule.id, body: { enabled: false, minimumGapMinutes: 90 } },
    ]);
    await waitFor(() => assert.match(container.textContent ?? "", /Đã lưu/));
  });
});

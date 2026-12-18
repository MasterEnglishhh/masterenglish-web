import assert from "node:assert/strict";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type {
  NotificationPreferences,
  NotificationPreferencesInput,
} from "../shared/notifications.model";
import { NotificationPreferencesCard } from "./notification-preferences-card";

const ok = <T,>(data: T): ApiResult<T> => ({ ok: true, data });
const failed: ApiResult<NotificationPreferences> = {
  ok: false,
  error: {
    code: "SERVER_ERROR",
    message: "Không lưu được tùy chọn thông báo.",
    status: 500,
    retryable: true,
  },
};

const preferences: NotificationPreferences = {
  inAppEnabled: true,
  emailEnabled: false,
  contentNotificationsEnabled: true,
  dailyReminderTime: "18:00",
  timezone: "Asia/Ho_Chi_Minh",
  quietHoursStart: "22:00",
  quietHoursEnd: "07:00",
  updatedAt: null,
};

let fetchPreferencesHandler: () => Promise<ApiResult<NotificationPreferences>>;
let updatePreferencesHandler: (
  body: NotificationPreferencesInput
) => Promise<ApiResult<NotificationPreferences>>;

vi.mock("@/features/auth", () => ({
  useAuthSession: () => ({
    user: { id: "user-1", roles: ["LEARNER"] },
    isLoading: false,
    error: null,
  }),
}));

vi.mock("../shared/notifications.api", () => ({
  fetchNotificationPreferences: () => fetchPreferencesHandler(),
  updateNotificationPreferences: (body: NotificationPreferencesInput) =>
    updatePreferencesHandler(body),
}));

describe("NotificationPreferencesCard", () => {
  beforeEach(() => {
    fetchPreferencesHandler = async () => ok(preferences);
    updatePreferencesHandler = async (body) => ok({ ...body, updatedAt: null });
  });

  async function renderLoaded() {
    const view = render(<NotificationPreferencesCard />);
    await waitFor(() =>
      assert.ok(view.container.querySelector('input[name="quietHoursStart"]'))
    );
    return view;
  }

  const inputByName = (container: HTMLElement, name: string) =>
    container.querySelector(`input[name="${name}"]`) as HTMLInputElement;

  it("preferences reject an incomplete quiet-hours pair without losing draft values", async () => {
    let saves = 0;
    updatePreferencesHandler = async () => {
      saves += 1;
      return ok(preferences);
    };

    const { container } = await renderLoaded();
    fireEvent.change(inputByName(container, "quietHoursEnd"), {
      target: { value: "" },
    });
    fireEvent.submit(container.querySelector("form")!);

    assert.equal(saves, 0);
    assert.match(container.textContent ?? "", /đủ giờ bắt đầu/);
    assert.equal(inputByName(container, "quietHoursStart").value, "22:00");
  });

  it("failed preference save keeps edits and allows retry; success uses server canonical values", async () => {
    let saves = 0;
    updatePreferencesHandler = async (body) =>
      ++saves === 1
        ? failed
        : ok({
            ...body,
            timezone: "Asia/Ho_Chi_Minh",
            updatedAt: "2026-11-28T01:00:00Z",
          });

    const { container } = await renderLoaded();
    fireEvent.change(inputByName(container, "timezone"), {
      target: { value: "Asia/Saigon" },
    });
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });

    assert.equal(inputByName(container, "timezone").value, "Asia/Saigon");
    assert.ok(screen.getAllByRole("alert").length > 0);

    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    await waitFor(() => assert.match(container.textContent ?? "", /Đã lưu/));
    assert.equal(inputByName(container, "timezone").value, "Asia/Ho_Chi_Minh");
  });

  it("preferences block duplicate submissions until the save finishes", async () => {
    let saves = 0;
    let finish!: (value: ApiResult<NotificationPreferences>) => void;
    updatePreferencesHandler = () => {
      saves += 1;
      return new Promise((resolve) => {
        finish = resolve;
      });
    };

    const { container } = await renderLoaded();
    const form = container.querySelector("form")!;

    await act(async () => {
      fireEvent.submit(form);
    });
    await act(async () => {
      fireEvent.submit(form);
    });

    assert.equal(saves, 1);
    assert.equal(container.querySelector("fieldset")?.disabled, true);

    await act(async () => {
      finish(ok(preferences));
    });
    assert.equal(container.querySelector("fieldset")?.disabled, false);
  });
});

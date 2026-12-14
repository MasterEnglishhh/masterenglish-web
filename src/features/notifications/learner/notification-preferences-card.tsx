"use client";

import { useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { Input } from "@/components/ui/forms/input";
import { useAuthSession } from "@/features/auth";
import { useApiResource } from "@/hooks/use-api-resource";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from "../shared/notifications.api";
import { useNotificationSave } from "../shared/use-notification-save";
import {
  validatePreferences,
  type NotificationPreferences,
  type NotificationPreferencesInput,
} from "../shared/notifications.model";

const loadPreferences = (signal: AbortSignal) =>
  fetchNotificationPreferences(signal);

export function NotificationPreferencesCard() {
  const { user, isLoading } = useAuthSession();
  if (isLoading) return <p role="status">Đang tải tùy chọn thông báo...</p>;
  if (!user?.roles.includes("LEARNER")) return null;
  return <PreferencesContent key={user.id} />;
}

function PreferencesContent() {
  const { data, error, isLoading, reload } = useApiResource(loadPreferences);
  if (!data)
    return error ? (
      <ErrorState
        message={error}
        onRetry={reload}
        idSuffix="-notification-preferences"
      />
    ) : (
      <p role="status">Đang tải tùy chọn thông báo...</p>
    );
  return (
    <PreferencesForm
      initial={data}
      key={data.updatedAt ?? "initial"}
      isLoading={isLoading}
    />
  );
}

function PreferencesForm({
  initial,
  isLoading,
}: {
  initial: NotificationPreferences;
  isLoading: boolean;
}) {
  const [draft, setDraft] = useState<NotificationPreferencesInput>(initial);
  const [validation, setValidation] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const { save, isSaving, error } = useNotificationSave(
    updateNotificationPreferences
  );
  const change = <K extends keyof NotificationPreferencesInput>(
    key: K,
    value: NotificationPreferencesInput[K]
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setValidation(null);
    setNotice("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const invalid = validatePreferences(draft);
    setValidation(invalid);
    setNotice("");
    if (invalid) return;
    const result = await save(draft);
    if (result) {
      setDraft(result);
      setNotice("Đã lưu tùy chọn thông báo.");
    }
  };
  return (
    <section
      id="notification-preferences"
      className="glass-card rounded-card-lg grid gap-4 p-5 sm:p-6"
      aria-labelledby="notification-preferences-title"
    >
      <div className="grid gap-1.5">
        <h2
          id="notification-preferences-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
        >
          Nhắc học theo nhịp của bạn
        </h2>
        <p className="text-text-muted m-0 text-sm font-semibold">
          Chọn kênh nhận tin và thời điểm phù hợp. Giờ yên lặng có thể qua nửa
          đêm.
        </p>
      </div>
      <form
        className="grid gap-4"
        onSubmit={submit}
        noValidate
        aria-busy={isSaving}
      >
        <fieldset
          className="m-0 grid min-w-0 gap-4 border-0 p-0 disabled:opacity-70"
          disabled={isSaving || isLoading}
        >
          <legend className="sr-only">Tùy chọn thông báo</legend>
          <div className="grid gap-1">
            <label
              htmlFor="pref-in-app"
              className="text-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold"
            >
              <Checkbox
                id="pref-in-app"
                name="inAppEnabled"
                checked={draft.inAppEnabled}
                onCheckedChange={(checked) =>
                  change("inAppEnabled", Boolean(checked))
                }
              />
              <span>Nhận thông báo trong ứng dụng</span>
            </label>
            <label
              htmlFor="pref-email"
              className="text-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold"
            >
              <Checkbox
                id="pref-email"
                name="emailEnabled"
                checked={draft.emailEnabled}
                onCheckedChange={(checked) =>
                  change("emailEnabled", Boolean(checked))
                }
              />
              <span>Nhận nhắc học qua email</span>
            </label>
            <label
              htmlFor="pref-content"
              className="text-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold"
            >
              <Checkbox
                id="pref-content"
                name="contentNotificationsEnabled"
                checked={draft.contentNotificationsEnabled}
                onCheckedChange={(checked) =>
                  change("contentNotificationsEnabled", Boolean(checked))
                }
              />
              <span>Nhận tin khi có nội dung học mới</span>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Giờ nhắc mỗi ngày
              <Input
                name="dailyReminderTime"
                type="time"
                step="60"
                value={draft.dailyReminderTime ?? ""}
                onChange={(event) =>
                  change("dailyReminderTime", event.target.value || null)
                }
              />
            </label>
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Múi giờ
              <Input
                name="timezone"
                value={draft.timezone}
                maxLength={60}
                required
                aria-describedby="notification-timezone-help"
                onChange={(event) => change("timezone", event.target.value)}
              />
            </label>
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Bắt đầu giờ yên lặng
              <Input
                name="quietHoursStart"
                type="time"
                step="60"
                value={draft.quietHoursStart ?? ""}
                onChange={(event) =>
                  change("quietHoursStart", event.target.value || null)
                }
              />
            </label>
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Kết thúc giờ yên lặng
              <Input
                name="quietHoursEnd"
                type="time"
                step="60"
                value={draft.quietHoursEnd ?? ""}
                onChange={(event) =>
                  change("quietHoursEnd", event.target.value || null)
                }
              />
            </label>
          </div>
          <small
            id="notification-timezone-help"
            className="text-text-muted text-xs font-semibold"
          >
            Ví dụ: Asia/Ho_Chi_Minh hoặc Europe/Paris. Để trống cả hai giờ yên
            lặng nếu không dùng.
          </small>
          <div>
            <Button variant="primary" type="submit">
              {isSaving ? "Đang lưu..." : "Lưu tùy chọn thông báo"}
            </Button>
          </div>
        </fieldset>
        {(validation || error) && (
          <ErrorState message={validation || error!} variant="inline" />
        )}
        <p
          role="status"
          className="text-indigo-deep m-0 min-h-5 text-sm font-bold"
        >
          {notice}
        </p>
      </form>
    </section>
  );
}

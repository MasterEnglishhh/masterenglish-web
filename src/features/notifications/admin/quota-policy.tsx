"use client";

import { useCallback, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { useApiResource } from "@/hooks/use-api-resource";
import { useNotificationSave } from "../shared/use-notification-save";
import {
  fetchQuotaPolicy,
  fetchQuotaUsage,
  updateQuotaPolicy,
} from "../shared/notifications.api";
import type { QuotaPolicy } from "../shared/notifications.model";

export function AdminQuota() {
  const loadPolicy = useCallback(
    (signal: AbortSignal) => fetchQuotaPolicy(signal),
    []
  );
  const loadUsage = useCallback(
    (signal: AbortSignal) => fetchQuotaUsage(signal),
    []
  );
  const policy = useApiResource(loadPolicy);
  const usage = useApiResource(loadUsage);
  return (
    <section
      aria-labelledby="admin-quota-title"
      aria-busy={policy.isLoading || usage.isLoading}
    >
      <div className="notification-toolbar">
        <h2 id="admin-quota-title">Hạn mức gửi thông báo</h2>
      </div>
      <p>
        Mức dùng và hạn mức được tính theo ngày UTC: ngày mới bắt đầu lúc 00:00
        UTC, tức 07:00 giờ Việt Nam.
      </p>
      <div className="notification-list">
        {usage.error && (
          <ErrorState
            message={usage.error}
            onRetry={usage.reload}
            variant="inline"
          />
        )}
        {usage.isLoading ? (
          <p role="status">Đang tải mức dùng...</p>
        ) : (
          usage.data && (
            <dl className="glass-card notification-card notification-facts">
              <div>
                <dt>Ngày tính (UTC)</dt>
                <dd>{usage.data.utcDay}</dd>
              </div>
              <div>
                <dt>Thông báo trong ứng dụng đã tạo</dt>
                <dd>{usage.data.inAppCreated}</dd>
              </div>
              <div>
                <dt>Email đã gửi đi</dt>
                <dd>{usage.data.emailDispatches}</dd>
              </div>
            </dl>
          )
        )}
        {policy.error && (
          <ErrorState
            message={policy.error}
            onRetry={policy.reload}
            variant="inline"
          />
        )}
        {policy.isLoading ? (
          <p role="status">Đang tải hạn mức...</p>
        ) : (
          policy.data && <QuotaForm initial={policy.data} />
        )}
      </div>
    </section>
  );
}

function QuotaForm({ initial }: { initial: QuotaPolicy }) {
  const [values, setValues] = useState(initial);
  const { isSaving, error, save: savePolicy } = useNotificationSave(updateQuotaPolicy);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setSavedNotice(null);
    setValidationError(null);
    const invalid = (Object.values(values) as number[]).some(
      (v) => !Number.isFinite(v) || v < 0
    );
    if (invalid) {
      setValidationError("Vui lòng nhập đầy đủ số hợp lệ không âm cho mọi hạn mức.");
      return;
    }
    const saved = await savePolicy(values);
    if (saved) {
      setValues(saved);
      setSavedNotice("Đã lưu hạn mức.");
    }
  }

  const field = (key: keyof QuotaPolicy, label: string, max: number) => (
    <label>
      <span>{label}</span>
      <input
        type="number"
        required
        inputMode="numeric"
        min={0}
        max={max}
        step={1}
        value={Number.isNaN(values[key]) ? "" : values[key]}
        onChange={(event) => {
          setSavedNotice(null);
          setValidationError(null);
          setValues((current) => ({
            ...current,
            [key]: event.target.valueAsNumber,
          }));
        }}
      />
    </label>
  );

  const alertMessage = validationError ?? error;

  return (
    <form
      className="glass-card notification-card"
      onSubmit={save}
      aria-busy={isSaving}
    >
      <fieldset className="notification-fields" disabled={isSaving}>
        <legend className="sr-only">Hạn mức gửi mỗi ngày</legend>
        <div className="notification-form-grid">
          {field(
            "userDailyEmailLimit",
            "Email mỗi người mỗi ngày (0–100)",
            100
          )}
          {field(
            "userDailyInAppLimit",
            "Thông báo trong ứng dụng mỗi người mỗi ngày (0–1000)",
            1000
          )}
          {field(
            "globalDailyEmailLimit",
            "Email toàn hệ thống mỗi ngày (0–1000000)",
            1000000
          )}
        </div>
        <button type="submit" className="btn-primary" disabled={isSaving}>
          {isSaving ? "Đang lưu..." : "Lưu hạn mức"}
        </button>
      </fieldset>
      {alertMessage && <p role="alert">{alertMessage}</p>}
      {savedNotice && <p role="status">{savedNotice}</p>}
    </form>
  );
}

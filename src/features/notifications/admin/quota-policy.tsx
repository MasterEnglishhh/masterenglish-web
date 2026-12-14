"use client";

import { useCallback, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { useApiResource } from "@/hooks/use-api-resource";
import { useNotificationSave } from "../shared/use-notification-save";
import {
  fetchQuotaPolicy,
  fetchQuotaUsage,
  updateQuotaPolicy,
} from "../shared/notifications.api";
import {
  validateQuotaPolicy,
  type QuotaPolicy,
} from "../shared/notifications.model";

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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="admin-quota-title"
          className="font-display text-ink m-0 text-xl font-extrabold"
        >
          Hạn mức gửi thông báo
        </h2>
      </div>
      <p className="text-text-muted mt-0 mb-4 text-sm font-semibold">
        Mức dùng và hạn mức được tính theo ngày UTC: ngày mới bắt đầu lúc 00:00
        UTC, tức 07:00 giờ Việt Nam.
      </p>
      <div className="grid gap-4">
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
            <dl className="glass-card rounded-card-lg m-0 grid grid-cols-1 gap-3 p-5 sm:grid-cols-3 sm:p-6">
              <div className="grid gap-1">
                <dt className="text-text-muted text-xs font-bold">
                  Ngày tính (UTC)
                </dt>
                <dd className="text-ink m-0 text-base font-black">
                  {usage.data.utcDay}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-text-muted text-xs font-bold">
                  Thông báo trong ứng dụng đã tạo
                </dt>
                <dd className="text-ink m-0 text-base font-black">
                  {usage.data.inAppCreated}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-text-muted text-xs font-bold">
                  Email đã gửi đi
                </dt>
                <dd className="text-ink m-0 text-base font-black">
                  {usage.data.emailDispatches}
                </dd>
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
  const {
    isSaving,
    error,
    save: savePolicy,
  } = useNotificationSave(updateQuotaPolicy);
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
      setValidationError(
        "Vui lòng nhập đầy đủ số hợp lệ không âm cho mọi hạn mức."
      );
      return;
    }
    const boundError = validateQuotaPolicy(values);
    if (boundError) {
      setValidationError(boundError);
      return;
    }
    const saved = await savePolicy(values);
    if (saved) {
      setValues(saved);
      setSavedNotice("Đã lưu hạn mức.");
    }
  }

  const field = (key: keyof QuotaPolicy, label: string, max: number) => (
    <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
      <span>{label}</span>
      <Input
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
      className="glass-card rounded-card-lg grid gap-4 p-5 sm:p-6"
      onSubmit={save}
      aria-busy={isSaving}
    >
      <fieldset
        className="m-0 grid min-w-0 gap-4 border-0 p-0 disabled:opacity-70"
        disabled={isSaving}
      >
        <legend className="sr-only">Hạn mức gửi mỗi ngày</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
        <div>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? "Đang lưu..." : "Lưu hạn mức"}
          </Button>
        </div>
      </fieldset>
      {alertMessage && (
        <p role="alert" className="text-danger-ink m-0 text-sm font-bold">
          {alertMessage}
        </p>
      )}
      {savedNotice && (
        <p role="status" className="text-indigo-deep m-0 text-sm font-bold">
          {savedNotice}
        </p>
      )}
    </form>
  );
}

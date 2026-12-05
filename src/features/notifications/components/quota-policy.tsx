import { useCallback, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/error-state";
import { apiErrorMessage } from "@/lib/http";
import { useApiResource } from "@/lib/use-api-resource";
import {
  fetchQuotaPolicy,
  fetchQuotaUsage,
  updateQuotaPolicy,
} from "../lib/notification-client";
import type { QuotaPolicy } from "../types/notification";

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
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const outcome = await updateQuotaPolicy(values);
    setBusy(false);
    setMessage(
      outcome.ok
        ? { ok: true, text: "Đã lưu hạn mức." }
        : { ok: false, text: apiErrorMessage(outcome) }
    );
  }

  const field = (key: keyof QuotaPolicy, label: string, max: number) => (
    <label>
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        step={1}
        value={Number.isNaN(values[key]) ? "" : values[key]}
        onChange={(event) =>
          setValues((current) => ({
            ...current,
            [key]: event.target.valueAsNumber,
          }))
        }
      />
    </label>
  );

  return (
    <form
      className="glass-card notification-card"
      onSubmit={save}
      aria-busy={busy}
    >
      <fieldset className="notification-fields">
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
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Đang lưu..." : "Lưu hạn mức"}
        </button>
      </fieldset>
      {message && <p role={message.ok ? "status" : "alert"}>{message.text}</p>}
    </form>
  );
}

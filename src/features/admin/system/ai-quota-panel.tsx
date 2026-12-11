"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import {
  fetchAiQuotaConfig,
  fetchAiQuotaPolicy,
  updateAiQuotaPolicy,
} from "./system.api";
import type { AiQuotaConfig, AiQuotaPolicy } from "./system.model";

const CONDITIONS: { key: keyof AiQuotaConfig; label: string }[] = [
  { key: "masterEnabled", label: "Công tắc tổng AI" },
  { key: "providerAvailable", label: "Nhà cung cấp AI sẵn sàng" },
  { key: "budgetConfigured", label: "Đã cấu hình ngân sách" },
  { key: "flagEnabled", label: "Cờ ai_tutor_chat đang bật" },
];

/** API lưu chi phí bằng micro-USD; form nhập bằng USD. */
const MICROS = 1_000_000;

const FIELDS: { key: keyof AiQuotaPolicy; label: string; usd?: true }[] = [
  { key: "userDailyRequests", label: "Lượt hỏi mỗi người mỗi ngày" },
  { key: "globalDailyRequests", label: "Lượt hỏi toàn hệ thống mỗi ngày" },
  { key: "userDailyTokens", label: "Token mỗi người mỗi ngày" },
  { key: "globalDailyTokens", label: "Token toàn hệ thống mỗi ngày" },
  {
    key: "userDailyCostMicros",
    label: "Chi phí mỗi người mỗi ngày (USD)",
    usd: true,
  },
  {
    key: "globalDailyCostMicros",
    label: "Chi phí toàn hệ thống mỗi ngày (USD)",
    usd: true,
  },
  { key: "userConcurrency", label: "Yêu cầu đồng thời mỗi người" },
  { key: "globalConcurrency", label: "Yêu cầu đồng thời toàn hệ thống" },
];

export function AiQuotaPanel({ flagRefreshKey }: { flagRefreshKey?: boolean } = {}) {
  const [config, setConfig] = useState<AiQuotaConfig | null>(null);
  const [policy, setPolicy] = useState<AiQuotaPolicy | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAiQuotaConfig(), fetchAiQuotaPolicy()]).then(([c, p]) => {
      if (!active) return;
      if (c.ok && p.ok) {
        setConfig(c.data);
        setPolicy(p.data);
        setLoadError(null);
      } else {
        setLoadError(
          !c.ok ? c.error.message : !p.ok ? p.error.message : null
        );
      }
    });
    return () => {
      active = false;
    };
  }, [attempt, flagRefreshKey]);

  return (
    <section
      className="glass-card mb-6 rounded-card-lg p-6"
      aria-labelledby="ai-quota-title"
    >
      <div className="mb-4">
        <span className="text-xs font-extrabold tracking-[0.14em] text-indigo-deep uppercase">
          TRỢ LÝ AI
        </span>
        <h2
          id="ai-quota-title"
          className="mt-1 font-display text-xl font-extrabold text-ink"
        >
          Hạn mức AI Tutor
        </h2>
      </div>
      <div className="space-y-4">
        {loadError && (
          <ErrorState
            message={loadError}
            onRetry={() => setAttempt((n) => n + 1)}
            variant="inline"
          />
        )}
        {config && (
          <>
            <p className="text-sm text-text-muted">
              AI Tutor chỉ hoạt động khi đủ bốn điều kiện:
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {CONDITIONS.map(({ key, label }) => (
                <li
                  key={key}
                  className="rounded-card-sm border border-border-subtle bg-white/80 px-3.5 py-2.5 text-sm text-ink"
                >
                  {label}: <strong>{config[key] ? "Đạt" : "Chưa đạt"}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
        {policy && (
          <AiQuotaForm
            key={`${attempt}-${String(flagRefreshKey)}`}
            initial={policy}
            onSaved={() => setAttempt((n) => n + 1)}
          />
        )}
      </div>
    </section>
  );
}

function AiQuotaForm({
  initial,
  onSaved,
}: {
  initial: AiQuotaPolicy;
  onSaved?: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const hasInvalid = FIELDS.some(
      ({ key }) => !Number.isFinite(values[key]) || values[key] < 0
    );
    if (hasInvalid) {
      setMessage({
        ok: false,
        text: "Vui lòng nhập đầy đủ số hợp lệ không âm cho mọi hạn mức.",
      });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await updateAiQuotaPolicy(values);
      if (result.ok) {
        setMessage({ ok: true, text: "Đã lưu hạn mức AI." });
        onSaved?.();
      } else {
        setMessage({ ok: false, text: result.error.message });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={save} aria-busy={busy}>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(({ key, label, usd }) => {
          const unit = usd ? MICROS : 1;
          return (
            <label key={key} className="grid gap-1.5">
              <span className="text-xs font-extrabold tracking-wide text-ink">
                {label}
              </span>
              <input
                className="h-11 w-full rounded-card-sm border border-border-subtle bg-white px-3.5 text-sm text-ink focus:border-indigo focus:outline-none"
                type="number"
                name={key}
                required
                inputMode={usd ? "decimal" : "numeric"}
                min={0}
                max={1000000000000 / unit}
                step={1 / unit}
                value={Number.isNaN(values[key]) ? "" : values[key] / unit}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [key]: Math.round(event.target.valueAsNumber * unit),
                  }))
                }
              />
            </label>
          );
        })}
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Đang lưu..." : "Lưu hạn mức AI"}
        </Button>
      </div>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={
            message.ok
              ? "text-sm font-semibold text-success-ink"
              : "text-sm font-semibold text-danger-ink"
          }
        >
          {message.text}
        </p>
      )}
    </form>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/error-state";
import {
  fetchAiQuotaConfig,
  fetchAiQuotaPolicy,
  updateAiQuotaPolicy,
} from "../../lib/admin-quota-client";
import type { AiQuotaConfig, AiQuotaPolicy } from "../../types/system-policy";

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
      if (c.success && p.success) {
        setConfig(c.data);
        setPolicy(p.data);
        setLoadError(null);
      } else {
        setLoadError(
          !c.success ? c.error.message : !p.success ? p.error.message : null
        );
      }
    });
    return () => {
      active = false;
    };
  }, [attempt, flagRefreshKey]);

  return (
    <section className="glass-card admin-card" aria-labelledby="ai-quota-title">
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">TRỢ LÝ AI</span>
          <h2 id="ai-quota-title">Hạn mức AI Tutor</h2>
        </div>
      </div>
      <div className="admin-form">
        {loadError && (
          <ErrorState
            message={loadError}
            onRetry={() => setAttempt((n) => n + 1)}
            variant="inline"
          />
        )}
        {config && (
          <>
            <p>AI Tutor chỉ hoạt động khi đủ bốn điều kiện:</p>
            <ul className="admin-list">
              {CONDITIONS.map(({ key, label }) => (
                <li key={key} className="admin-list-item">
                  <span className="admin-list-body">
                    {label}: <strong>{config[key] ? "Đạt" : "Chưa đạt"}</strong>
                  </span>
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
      if (result.success) {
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
    <form className="admin-form" onSubmit={save} aria-busy={busy}>
      <div className="admin-form-grid">
        {FIELDS.map(({ key, label, usd }) => {
          const unit = usd ? MICROS : 1;
          return (
            <label key={key} className="draft-field">
              <span className="field-label">{label}</span>
              <input
                className="field-input"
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
      <div className="admin-form-actions">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Đang lưu..." : "Lưu hạn mức AI"}
        </button>
      </div>
      {message && <p role={message.ok ? "status" : "alert"}>{message.text}</p>}
    </form>
  );
}

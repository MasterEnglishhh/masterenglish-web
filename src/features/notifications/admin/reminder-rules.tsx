"use client";

import { useCallback, useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { Input } from "@/components/ui/forms/input";
import { useApiResource } from "@/hooks/use-api-resource";
import { useNotificationSave } from "../shared/use-notification-save";
import {
  fetchReminderRule,
  fetchReminderRules,
  updateReminderRule,
} from "../shared/notifications.api";
import {
  reminderRuleUpdateSchema,
  type ReminderRule,
} from "../shared/notifications.model";

const loadRules = (signal: AbortSignal) => fetchReminderRules(signal);

export function ReminderRules() {
  const { data, error, isLoading, reload } = useApiResource(loadRules);
  const [editingId, setEditingId] = useState<string | null>(null);
  return (
    <section aria-label="Quy tắc nhắc học" aria-busy={isLoading}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-ink m-0 text-xl font-extrabold">
          Quy tắc nhắc học
        </h2>
        <Button variant="ghost" size="sm" disabled={isLoading} onClick={reload}>
          Tải lại quy tắc
        </Button>
      </div>
      <p className="text-text-muted mt-0 mb-4 text-sm font-semibold">
        Mỗi quy tắc có thể bật/tắt và đặt khoảng cách tối thiểu giữa hai lần
        nhắc.
      </p>
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {isLoading && !data ? (
        <p role="status">Đang tải quy tắc...</p>
      ) : data?.length === 0 ? (
        <EmptyState title="Chưa có quy tắc nhắc học" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {data?.map((rule) =>
            editingId === rule.id ? (
              <RuleEditor
                key={rule.id}
                id={rule.id}
                onClose={() => setEditingId(null)}
                onSaved={reload}
              />
            ) : (
              <div
                key={rule.id}
                className="glass-card rounded-card-lg flex flex-col items-start gap-2.5 p-5"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <strong className="text-ink font-extrabold">
                    {rule.code}
                  </strong>
                  <Badge variant={rule.enabled ? "success" : "neutral"}>
                    {rule.enabled ? "Đang bật" : "Đã tắt"}
                  </Badge>
                </div>
                <p className="text-text-muted m-0 text-sm font-semibold">
                  Tối thiểu {rule.minimumGapMinutes} phút
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingId(rule.id)}
                >
                  Chỉnh sửa {rule.code}
                </Button>
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}

function RuleEditor({
  id,
  onClose,
  onSaved,
}: {
  id: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const load = useCallback(
    (signal: AbortSignal) => fetchReminderRule(id, signal),
    [id]
  );
  const { data, error, isLoading, reload } = useApiResource(load);
  return (
    <div className="glass-card rounded-card-lg grid gap-3 p-5">
      <div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Đóng chỉnh sửa
        </Button>
      </div>
      {isLoading && <p role="status">Đang tải chi tiết quy tắc...</p>}
      {error && (
        <ErrorState message={error} onRetry={reload} variant="inline" />
      )}
      {data && <RuleForm rule={data} onSaved={onSaved} />}
    </div>
  );
}

function RuleForm({
  rule,
  onSaved,
}: {
  rule: ReminderRule;
  onSaved: () => void;
}) {
  const [enabled, setEnabled] = useState(rule.enabled);
  const [gap, setGap] = useState(String(rule.minimumGapMinutes));
  const [validation, setValidation] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const { save, error, isSaving } = useNotificationSave(
    (body: Pick<ReminderRule, "enabled" | "minimumGapMinutes">, signal) =>
      updateReminderRule(rule.id, body, signal)
  );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    const parsed = /^\d+$/.test(gap)
      ? reminderRuleUpdateSchema.safeParse({
          enabled,
          minimumGapMinutes: Number(gap),
        })
      : null;
    if (!parsed?.success) {
      setValidation("Khoảng cách nhắc phải là số phút nguyên từ 0 đến 43200.");
      return;
    }
    setValidation(null);
    const saved = await save(parsed.data);
    if (saved) {
      setEnabled(saved.enabled);
      setGap(String(saved.minimumGapMinutes));
      setNotice("Đã lưu quy tắc.");
      onSaved();
    }
  };
  const checkboxId = `rule-enabled-${rule.id}`;
  return (
    <form
      className="grid gap-3"
      onSubmit={submit}
      aria-busy={isSaving}
      noValidate
    >
      <fieldset
        className="m-0 grid min-w-0 gap-3.5 border-0 p-0 disabled:opacity-70"
        disabled={isSaving}
      >
        <legend className="text-ink mb-1 text-base font-extrabold">
          <strong>{rule.code}</strong>
        </legend>
        <label
          htmlFor={checkboxId}
          className="text-ink flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold"
        >
          <Checkbox
            id={checkboxId}
            name="enabled"
            checked={enabled}
            onCheckedChange={(checked) => {
              setEnabled(Boolean(checked));
              setNotice("");
            }}
          />
          <span>Bật quy tắc</span>
        </label>
        <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
          Khoảng cách tối thiểu (phút)
          <Input
            type="number"
            name="minimumGapMinutes"
            min="0"
            max="43200"
            step="1"
            required
            value={gap}
            onChange={(event) => {
              setGap(event.target.value);
              setNotice("");
            }}
          />
        </label>
        <small className="text-text-muted text-xs font-semibold">
          Từ 0 đến 43200 phút (30 ngày).
        </small>
        <div>
          <Button type="submit" variant="primary">
            {isSaving ? "Đang lưu..." : "Lưu quy tắc"}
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
  );
}

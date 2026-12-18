"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  fieldError,
  StatusLine,
  type SaveStatus,
} from "@/components/shared/feedback/save-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { fetchLearningGoal, updateLearningGoal } from "../goal.api";
import { toLocalIsoDate, validateGoalInput } from "../goal.model";

/** Thẻ mục tiêu học trong trang tài khoản (`/learn/account`). */
export function AccountGoalForm() {
  const [loaded, setLoaded] = useState(false);
  // Không biết đã có mục tiêu hay chưa: không mở form rỗng (dễ lưu đè mục tiêu đang có).
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [targetScore, setTargetScore] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });

  useEffect(() => {
    let active = true;
    void fetchLearningGoal().then((result) => {
      if (!active) return;
      if (!result.ok) setLoadError(result.error.message);
      else {
        setLoadError(null);
        if (result.data) {
          setTargetScore(String(result.data.targetScore));
          setDailyMinutes(String(result.data.dailyMinutes));
          setTargetDate(result.data.targetDate ?? "");
        }
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [reloadToken]);

  function retryLoad() {
    setLoaded(false);
    setLoadError(null);
    setReloadToken((value) => value + 1);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateGoalInput({
      targetScore: targetScore === "" ? Number.NaN : Number(targetScore),
      dailyMinutes: dailyMinutes === "" ? Number.NaN : Number(dailyMinutes),
      targetDate,
    });
    if (!validation.ok) {
      const fieldErrors = Object.fromEntries(
        Object.entries(validation.errors).filter(([, message]) =>
          Boolean(message)
        )
      ) as Record<string, string>;
      return setStatus({
        kind: "error",
        error: {
          status: 400,
          message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
          fieldErrors,
        },
      });
    }
    setStatus({ kind: "saving" });
    const result = await updateLearningGoal(validation.value);
    if (!result.ok) return setStatus({ kind: "error", error: result.error });
    setTargetScore(String(result.data.targetScore));
    setDailyMinutes(String(result.data.dailyMinutes));
    setTargetDate(result.data.targetDate ?? "");
    setStatus({ kind: "saved", message: "Đã lưu mục tiêu học tập." });
  }

  return (
    <form
      className="glass-card rounded-card-lg grid gap-4 p-6 sm:p-7"
      onSubmit={onSubmit}
      noValidate
    >
      <h2 className="font-display text-ink m-0 text-xl font-black">
        Mục tiêu học tập
      </h2>
      {!loaded ? (
        <p role="status" className="text-text-muted m-0 text-sm font-semibold">
          Đang tải mục tiêu...
        </p>
      ) : loadError ? (
        <div role="alert" className="grid gap-3">
          <p className="rounded-card-sm bg-danger-soft text-danger-ink m-0 border border-[rgba(192,57,43,0.22)] px-3.5 py-2.5 text-sm font-bold">
            {loadError}
          </p>
          <Button
            variant="primary"
            size="lg"
            className="mt-1.5 min-h-[54px] w-full border-0"
            onClick={retryLoad}
          >
            Thử lại
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label
                htmlFor="goal-score"
                className="text-ink text-sm font-extrabold"
              >
                Điểm TOEIC mục tiêu
              </label>
              <Input
                id="goal-score"
                type="number"
                min={10}
                max={990}
                step={5}
                required
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                aria-invalid={Boolean(fieldError(status, "targetScore"))}
                aria-describedby={
                  fieldError(status, "targetScore")
                    ? "goal-score-error"
                    : undefined
                }
              />
              {fieldError(status, "targetScore") && (
                <small
                  id="goal-score-error"
                  className="text-danger text-xs font-bold"
                  role="alert"
                >
                  {fieldError(status, "targetScore")}
                </small>
              )}
            </div>
            <div className="grid gap-1.5">
              <label
                htmlFor="goal-minutes"
                className="text-ink text-sm font-extrabold"
              >
                Số phút mỗi ngày
              </label>
              <Input
                id="goal-minutes"
                type="number"
                min={5}
                max={240}
                required
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(e.target.value)}
                aria-invalid={Boolean(fieldError(status, "dailyMinutes"))}
                aria-describedby={
                  fieldError(status, "dailyMinutes")
                    ? "goal-minutes-error"
                    : undefined
                }
              />
              {fieldError(status, "dailyMinutes") && (
                <small
                  id="goal-minutes-error"
                  className="text-danger text-xs font-bold"
                  role="alert"
                >
                  {fieldError(status, "dailyMinutes")}
                </small>
              )}
            </div>
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor="goal-date"
              className="text-ink text-sm font-extrabold"
            >
              Ngày thi dự kiến
            </label>
            <Input
              id="goal-date"
              type="date"
              min={toLocalIsoDate()}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              aria-invalid={Boolean(fieldError(status, "targetDate"))}
              aria-describedby={
                fieldError(status, "targetDate") ? "goal-date-error" : undefined
              }
            />
            {fieldError(status, "targetDate") && (
              <small
                id="goal-date-error"
                className="text-danger text-xs font-bold"
                role="alert"
              >
                {fieldError(status, "targetDate")}
              </small>
            )}
          </div>
          <StatusLine status={status} />
          <Button
            variant="primary"
            size="lg"
            className="mt-1.5 min-h-[54px] w-full border-0"
            type="submit"
            disabled={status.kind === "saving" || !targetScore || !dailyMinutes}
            aria-busy={status.kind === "saving"}
          >
            {status.kind === "saving" ? "Đang lưu..." : "Lưu mục tiêu"}
          </Button>
        </>
      )}
    </form>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { Input } from "@/components/ui/forms/input";
import { GoalRangeField } from "./goal-range-field";
import type { LearningGoal } from "../goal.api";
import { GOAL_LIMITS } from "../goal.model";
import { useGoalForm } from "../hooks/use-goal-form";
import type { LearningGoalInput } from "../hooks/use-learning-goal";

interface GoalEditModalProps {
  goal: LearningGoal | null;
  isOpen: boolean;
  isSubmitting: boolean;
  /** Lý do server từ chối (vd. 400/429/5xx), hiển thị trong hộp thoại. */
  serverError?: string | null;
  onClose: () => void;
  onSave: (input: LearningGoalInput) => Promise<boolean>;
}

const scorePresets = [450, 600, 750, 850, 900];
const minutePresets = [15, 30, 45, 60];

/**
 * Chỉ dựng biểu mẫu khi hộp thoại mở. Mỗi lần mở là một lần mount mới nên giá trị
 * khởi tạo luôn lấy từ mục tiêu đã lưu, không còn sót chỉnh sửa chưa lưu của lần trước.
 */
export function GoalEditModal(props: GoalEditModalProps) {
  if (!props.isOpen) return null;
  return <GoalEditDialog {...props} />;
}

function GoalEditDialog({
  goal,
  isSubmitting,
  serverError,
  onClose,
  onSave,
}: GoalEditModalProps) {
  const form = useGoalForm(goal, onSave);
  const firstControl = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstControl.current?.focus();
  }, []);

  return (
    <Dialog
      kicker="KẾ HOẠCH HỌC TẬP"
      title={goal ? "Cập nhật Mục tiêu TOEIC" : "Thiết lập Mục tiêu TOEIC"}
      busy={isSubmitting}
      onClose={onClose}
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-card-sm bg-danger-soft text-danger-ink mb-4 border border-[rgba(192,57,43,0.22)] px-3.5 py-2.5 text-sm font-bold"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={form.submit} noValidate className="grid gap-5">
        <GoalRangeField
          id="targetScoreInput"
          errorId="targetScoreError"
          label="Điểm TOEIC mục tiêu:"
          display={
            <span
              className="font-display text-indigo text-lg font-black tabular-nums"
              aria-hidden="true"
            >
              {form.targetScore}{" "}
              <small className="text-text-muted text-xs font-extrabold">
                / {GOAL_LIMITS.maxScore}
              </small>
            </span>
          }
          min={GOAL_LIMITS.minScore}
          max={GOAL_LIMITS.maxScore}
          step={GOAL_LIMITS.scoreStep}
          value={form.targetScore}
          onChange={form.setTargetScore}
          valueText={`${form.targetScore} trên ${GOAL_LIMITS.maxScore} điểm`}
          error={form.errors.targetScore}
          presetsLabel="Chọn nhanh:"
          presets={scorePresets}
          inputRef={firstControl}
        />

        <GoalRangeField
          id="dailyMinutesInput"
          errorId="dailyMinutesError"
          label="Thời gian học mỗi ngày:"
          display={
            <span
              className="font-display text-ink text-lg font-black tabular-nums"
              aria-hidden="true"
            >
              {form.dailyMinutes}{" "}
              <small className="text-text-muted text-xs font-bold">
                phút / ngày
              </small>
            </span>
          }
          min={GOAL_LIMITS.minMinutes}
          max={GOAL_LIMITS.maxMinutes}
          step={5}
          value={form.dailyMinutes}
          onChange={form.setDailyMinutes}
          valueText={`${form.dailyMinutes} phút mỗi ngày`}
          error={form.errors.dailyMinutes}
          presetsLabel="Gợi ý:"
          presets={minutePresets}
          presetText={(minutes) => `${minutes} phút`}
        />

        <div className="grid gap-1.5">
          <label
            htmlFor="targetDateInput"
            className="text-ink text-sm font-extrabold"
          >
            Ngày dự kiến thi / Hoàn thành mục tiêu (Tùy chọn):
          </label>
          <Input
            id="targetDateInput"
            type="date"
            min={form.todayStr}
            value={form.targetDate}
            aria-invalid={Boolean(form.errors.targetDate)}
            aria-describedby={
              form.errors.targetDate ? "targetDateError" : undefined
            }
            onChange={(event) => form.setTargetDate(event.target.value)}
          />
          {form.errors.targetDate && (
            <small
              id="targetDateError"
              role="alert"
              className="text-danger text-xs font-bold"
            >
              {form.errors.targetDate}
            </small>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button
            variant="lime"
            size="sm"
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? "Đang lưu..." : "Lưu mục tiêu"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

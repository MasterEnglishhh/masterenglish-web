"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { LearningGoal } from "../goal.api";
import {
  createGoalFormSchema,
  toLocalIsoDate,
  type GoalFieldErrors,
  type GoalValues,
} from "../goal.model";
import type { LearningGoalInput } from "./use-learning-goal";

/**
 * Trạng thái của biểu mẫu sửa mục tiêu: dùng React Hook Form + Zod, giữ mặc định
 * 650 điểm, 30 phút mỗi ngày khi chưa có mục tiêu.
 */
export function useGoalForm(
  goal: LearningGoal | null,
  onSave: (input: LearningGoalInput) => Promise<boolean>
) {
  const [todayStr] = useState(() => toLocalIsoDate());
  const defaultTargetScore = goal?.targetScore ?? 650;
  const defaultDailyMinutes = goal?.dailyMinutes ?? 30;
  const defaultTargetDate = goal?.targetDate ?? "";
  const form = useForm<GoalValues>({
    resolver: zodResolver(createGoalFormSchema(todayStr)),
    defaultValues: {
      targetScore: defaultTargetScore,
      dailyMinutes: defaultDailyMinutes,
      targetDate: defaultTargetDate,
    },
  });

  const targetScore = useWatch({
    control: form.control,
    name: "targetScore",
    defaultValue: defaultTargetScore,
  });
  const dailyMinutes = useWatch({
    control: form.control,
    name: "dailyMinutes",
    defaultValue: defaultDailyMinutes,
  });
  const targetDate = useWatch({
    control: form.control,
    name: "targetDate",
    defaultValue: defaultTargetDate,
  });

  const errors: GoalFieldErrors = {
    ...(form.formState.errors.targetScore?.message
      ? { targetScore: form.formState.errors.targetScore.message }
      : {}),
    ...(form.formState.errors.dailyMinutes?.message
      ? { dailyMinutes: form.formState.errors.dailyMinutes.message }
      : {}),
    ...(form.formState.errors.targetDate?.message
      ? { targetDate: form.formState.errors.targetDate.message }
      : {}),
  };

  async function submit(event: FormEvent) {
    await form.handleSubmit(async (data) => {
      await onSave({
        targetScore: data.targetScore,
        dailyMinutes: data.dailyMinutes,
        targetDate: data.targetDate.trim() || null,
      });
    })(event);
  }

  return {
    targetScore,
    setTargetScore: (value: number) =>
      form.setValue("targetScore", value, { shouldDirty: true }),
    dailyMinutes,
    setDailyMinutes: (value: number) =>
      form.setValue("dailyMinutes", value, { shouldDirty: true }),
    targetDate,
    setTargetDate: (value: string) =>
      form.setValue("targetDate", value, { shouldDirty: true }),
    errors,
    todayStr,
    submit,
  };
}

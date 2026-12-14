"use client";

import { Calendar, Clock, Edit3, Target } from "lucide-react";
import { Mascot } from "@/components/shared/mascot";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GoalEditModal } from "./goal-edit-modal";
import { daysUntil, formatGoalDate, GOAL_LIMITS } from "../goal.model";
import { useFocusReturn } from "../hooks/use-focus-return";
import { useLearningGoal } from "../hooks/use-learning-goal";

function daysRemainingLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days < 0) return "đã quá hạn";
  if (days === 0) return "hạn đích là hôm nay";
  return `còn ${days} ngày`;
}

/** Thẻ mục tiêu học tập: bốn trạng thái tách bạch là đang tải, lỗi tải, chưa đặt và đã có mục tiêu. */
export function GoalCard({ onSaved }: { onSaved?: () => void }) {
  const {
    goal,
    isLoading,
    loadError,
    isSubmitting,
    saveError,
    isModalOpen,
    openModal,
    closeModal,
    saveGoal,
    refreshGoal,
  } = useLearningGoal();
  const { fallbackRef, remember } = useFocusReturn(isModalOpen);
  const open = () => {
    remember();
    openModal();
  };

  if (isLoading) {
    return (
      <aside
        className="glass-card rounded-card-lg grid gap-3 p-6"
        role="status"
        aria-label="Đang tải mục tiêu học tập"
      >
        <span className="section-kicker">MỤC TIÊU CỦA BẠN</span>
        <Skeleton variant="line-lg" />
        <Skeleton />
        <Skeleton variant="line-sm" />
      </aside>
    );
  }

  // Không rõ đã có mục tiêu hay chưa: không được hiện trạng thái "Chưa đặt mục tiêu"
  // (người học có thể vô tình ghi đè mục tiêu đang có).
  if (loadError) {
    return (
      <aside
        className="glass-card rounded-card-lg grid gap-3 p-6"
        aria-label="Mục tiêu học tập"
      >
        <span className="section-kicker">MỤC TIÊU HỌC TẬP</span>
        <div role="alert" className="grid gap-2.5 text-sm">
          <h3 className="font-display text-ink m-0 text-base font-black">
            Chưa tải được mục tiêu
          </h3>
          <p className="text-danger-ink m-0 font-semibold">{loadError}</p>
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={refreshGoal}
          >
            Thử lại
          </Button>
        </div>
      </aside>
    );
  }

  const daysRemaining = goal?.targetDate ? daysUntil(goal.targetDate) : null;
  const remainingLabel = daysRemainingLabel(daysRemaining);
  const scorePercent = goal
    ? Math.min(100, Math.round((goal.targetScore / GOAL_LIMITS.maxScore) * 100))
    : 0;

  return (
    <>
      <aside
        className="glass-card rounded-card-lg grid gap-4 p-6"
        aria-label="Mục tiêu học tập"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="section-kicker">MỤC TIÊU HỌC TẬP</span>
          <button
            ref={fallbackRef}
            type="button"
            className="border-border-subtle text-ink hover:border-indigo/40 hover:text-indigo grid size-11 cursor-pointer place-items-center rounded-full border bg-white/80 transition-colors hover:bg-white"
            onClick={open}
            title="Chỉnh sửa mục tiêu"
            aria-label={
              goal ? "Chỉnh sửa mục tiêu học tập" : "Đặt mục tiêu học tập"
            }
          >
            <Edit3 size={16} aria-hidden="true" />
          </button>
        </div>

        {goal ? (
          <>
            <div className="grid gap-1" data-testid="goal-score">
              <span className="text-text-muted text-[11px] font-extrabold tracking-[0.12em] uppercase">
                ĐIỂM HƯỚNG TỚI
              </span>
              <strong className="font-display text-ink text-4xl font-black tabular-nums">
                {goal.targetScore}{" "}
                <small className="text-indigo text-sm font-extrabold">
                  TOEIC
                </small>
              </strong>
            </div>
            {/* Tỷ lệ điểm mục tiêu trên thang 990 (trang trí, không phải tiến độ học). */}
            <div
              className="rounded-pill bg-lavender h-2.5 overflow-hidden"
              aria-hidden="true"
            >
              <span
                className="rounded-pill bg-indigo block h-full transition-[width] duration-300"
                style={{ width: `${scorePercent}%` }}
              />
            </div>
            <ul className="text-text-muted m-0 grid list-none gap-2.5 p-0 text-sm font-semibold">
              <li className="flex items-center gap-2">
                <Clock
                  size={16}
                  aria-hidden="true"
                  className="text-indigo shrink-0"
                />
                <span>
                  Cam kết:{" "}
                  <strong className="text-ink">
                    {goal.dailyMinutes} phút / ngày
                  </strong>
                </span>
              </li>
              {goal.targetDate && (
                <li className="flex items-center gap-2">
                  <Calendar
                    size={16}
                    aria-hidden="true"
                    className="text-indigo shrink-0"
                  />
                  <span>
                    Hạn đích:{" "}
                    <strong className="text-ink">
                      {formatGoalDate(goal.targetDate)}
                    </strong>
                    {remainingLabel && (
                      <em className="text-indigo-deep ml-1.5 font-extrabold not-italic">
                        ({remainingLabel})
                      </em>
                    )}
                  </span>
                </li>
              )}
            </ul>
            <Button variant="ghost" size="sm" className="w-full" onClick={open}>
              Chỉnh sửa mục tiêu
            </Button>
          </>
        ) : (
          <div className="grid justify-items-center gap-3 text-center">
            <Mascot expression="thinking" idSuffix="-goal" className="w-24" />
            <h3 className="font-display text-ink m-0 text-lg font-black">
              Chưa đặt mục tiêu TOEIC
            </h3>
            <p className="text-text-muted m-0 text-sm leading-relaxed font-semibold">
              Xác định điểm số mong muốn và thời gian ôn luyện mỗi ngày để hệ
              thống cá nhân hóa lộ trình cho bạn.
            </p>
            <Button variant="lime" size="sm" className="w-full" onClick={open}>
              <Target size={14} aria-hidden="true" /> Đặt mục tiêu ngay
            </Button>
          </div>
        )}
      </aside>
      <GoalEditModal
        goal={goal}
        isOpen={isModalOpen}
        isSubmitting={isSubmitting}
        serverError={saveError}
        onClose={closeModal}
        onSave={async (input) => {
          const saved = await saveGoal(input);
          if (saved) onSaved?.();
          return saved;
        }}
      />
    </>
  );
}

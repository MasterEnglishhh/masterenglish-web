"use client";

import type { ReactNode, Ref } from "react";
import { Button } from "@/components/ui/button";

interface GoalRangeFieldProps {
  id: string;
  errorId: string;
  label: string;
  /** Giá trị đang chọn, hiển thị bên phải nhãn (nơi gọi tự định dạng). */
  display: ReactNode;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  /** Mô tả giá trị cho trình đọc màn hình, vd. "750 trên 990 điểm". */
  valueText: string;
  error?: string;
  presetsLabel: string;
  presets: readonly number[];
  presetText?: (value: number) => string;
  inputRef?: Ref<HTMLInputElement>;
}

/** Thanh trượt có nhãn, thông báo lỗi và các nút chọn nhanh. */
export function GoalRangeField({
  id,
  errorId,
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
  valueText,
  error,
  presetsLabel,
  presets,
  presetText = String,
  inputRef,
}: GoalRangeFieldProps) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-ink text-sm font-extrabold">
          {label}
        </label>
        {display}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="range"
        className="accent-indigo h-2.5 w-full cursor-pointer"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {error && (
        <small
          id={errorId}
          role="alert"
          className="text-danger text-xs font-bold"
        >
          {error}
        </small>
      )}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-text-muted text-xs font-bold">
          {presetsLabel}
        </span>
        {presets.map((preset) => (
          <Button
            key={preset}
            aria-pressed={value === preset}
            variant={value === preset ? "lime" : "ghost"}
            size="sm"
            onClick={() => onChange(preset)}
          >
            {presetText(preset)}
          </Button>
        ))}
      </div>
    </div>
  );
}

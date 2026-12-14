import React from "react";
import { Input } from "@/components/ui/forms/input";
import { cn } from "@/lib/cn";

export interface AuthFieldProps {
  id: string;
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  value?: string;
  defaultValue?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  showPasswordToggle?: boolean;
  isPasswordVisible?: boolean;
  onTogglePassword?: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  rightLabelElement?: React.ReactNode;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
}

export function AuthField({
  id,
  name,
  label,
  type = "text",
  value,
  defaultValue,
  onChange,
  placeholder,
  autoComplete,
  required,
  error,
  helperText,
  showPasswordToggle,
  isPasswordVisible,
  onTogglePassword,
  inputRef,
  rightLabelElement,
  disabled,
  minLength,
  maxLength,
}: AuthFieldProps) {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const effectiveType = showPasswordToggle
    ? isPasswordVisible
      ? "text"
      : "password"
    : type;

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-ink text-sm font-extrabold">
          {label}
        </label>
        {rightLabelElement}
      </div>

      <div className="relative min-w-0">
        <Input
          ref={inputRef}
          id={id}
          name={name}
          type={effectiveType}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          minLength={minLength}
          maxLength={maxLength}
          className={cn(showPasswordToggle && "pr-16")}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helpId : undefined}
        />
        {showPasswordToggle && onTogglePassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            aria-label={isPasswordVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            tabIndex={0}
            className="text-indigo-deep hover:bg-lavender absolute top-1/2 right-1.5 inline-flex min-h-10 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-extrabold transition-colors"
          >
            {isPasswordVisible ? "Ẩn" : "Hiện"}
          </button>
        )}
      </div>

      {error ? (
        <small
          className="text-danger text-xs font-bold"
          id={errorId}
          role="alert"
        >
          {error}
        </small>
      ) : helperText ? (
        <small className="text-text-muted text-xs font-semibold" id={helpId}>
          {helperText}
        </small>
      ) : null}
    </div>
  );
}

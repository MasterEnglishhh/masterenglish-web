"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthField } from "../session/components/auth-field";
import { useLoginForm } from "./use-login-form";

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const {
    values,
    errors,
    status,
    serverError,
    cooldownSeconds,
    isPasswordVisible,
    emailRef,
    passwordRef,
    togglePasswordVisibility,
    handleFieldChange,
    onSubmit,
    retry,
  } = useLoginForm({ redirectTo: redirectParam });

  const isSubmitting = status === "submitting";
  const isBlockedByCooldown = cooldownSeconds > 0;
  const isSubmitDisabled = isSubmitting || isBlockedByCooldown;

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {searchParams.get("reset") === "1" && (
        <div
          className="rounded-card-sm border-mint bg-mint/55 text-success-ink flex items-start gap-2.5 border px-3.5 py-3 text-sm"
          role="status"
        >
          <span aria-hidden="true" className="font-black">
            ✓
          </span>
          <div className="grid gap-0.5">
            <strong className="font-extrabold">
              Mật khẩu đã được cập nhật
            </strong>
            <p className="m-0 font-semibold">
              Các phiên đăng nhập cũ đã được thu hồi. Hãy đăng nhập bằng mật
              khẩu mới.
            </p>
          </div>
        </div>
      )}
      {searchParams.get("registered") === "1" && (
        <div
          className="rounded-card-sm border-mint bg-mint/55 text-success-ink flex items-start gap-2.5 border px-3.5 py-3 text-sm"
          role="status"
        >
          <span aria-hidden="true" className="font-black">
            ✓
          </span>
          <div className="grid gap-0.5">
            <strong className="font-extrabold">Email đã được xác minh</strong>
            <p className="m-0 font-semibold">
              Tài khoản đã sẵn sàng. Đăng nhập để bắt đầu nhé.
            </p>
          </div>
        </div>
      )}
      {isBlockedByCooldown && (
        <div
          className="rounded-card-sm bg-warning-soft text-warning-ink flex items-start gap-2.5 border border-amber-300/70 px-3.5 py-3 text-sm"
          role="alert"
        >
          <span aria-hidden="true">⏱</span>
          <div className="grid gap-0.5">
            <strong className="font-extrabold">Giới hạn lượt đăng nhập</strong>
            <p className="m-0 font-semibold">
              Vui lòng chờ{" "}
              <span className="font-black tabular-nums">{cooldownSeconds}</span>{" "}
              giây nữa trước khi thử lại.
            </p>
          </div>
        </div>
      )}

      {serverError && !isBlockedByCooldown && (
        <div
          className={
            serverError.code === "BAD_CREDENTIALS"
              ? "rounded-card-sm bg-warning-soft text-warning-ink flex items-start gap-2.5 border border-amber-300/70 px-3.5 py-3 text-sm"
              : "rounded-card-sm bg-danger-soft text-danger-ink flex items-start gap-2.5 border border-[rgba(192,57,43,0.22)] px-3.5 py-3 text-sm"
          }
          role="alert"
        >
          <span aria-hidden="true">
            {serverError.code === "BAD_CREDENTIALS" ? "⚠" : "✳"}
          </span>
          <div className="grid gap-1">
            <strong className="font-extrabold">
              {serverError.code === "BAD_CREDENTIALS"
                ? "Đăng nhập không thành công"
                : serverError.code === "SERVICE_UNAVAILABLE"
                  ? "Dịch vụ đang cập nhật"
                  : "Không thể hoàn tất yêu cầu"}
            </strong>
            <p className="m-0 font-semibold">{serverError.message}</p>
            {serverError.retryable && (
              <button
                type="button"
                onClick={retry}
                className="mt-1 inline-flex min-h-10 cursor-pointer items-center justify-self-start rounded-lg border border-current/25 bg-white/80 px-3 text-xs font-extrabold text-current hover:bg-white"
                disabled={isSubmitting}
              >
                ↻ Thử lại ngay
              </button>
            )}
          </div>
        </div>
      )}

      <AuthField
        inputRef={emailRef}
        id="auth-email"
        name="email"
        label="Email"
        type="email"
        value={values.email}
        onChange={(e) => handleFieldChange("email", e.target.value)}
        placeholder="ban@example.com"
        autoComplete="email"
        required
        disabled={isSubmitting || isBlockedByCooldown}
        error={errors.email}
      />

      <AuthField
        inputRef={passwordRef}
        id="auth-password"
        name="password"
        label="Mật khẩu"
        type="password"
        value={values.password}
        onChange={(e) => handleFieldChange("password", e.target.value)}
        placeholder="Nhập mật khẩu"
        autoComplete="current-password"
        required
        disabled={isSubmitting || isBlockedByCooldown}
        error={errors.password}
        showPasswordToggle
        isPasswordVisible={isPasswordVisible}
        onTogglePassword={togglePasswordVisibility}
        rightLabelElement={
          <Link
            href={
              redirectParam
                ? `/forgot-password?redirect=${encodeURIComponent(redirectParam)}`
                : "/forgot-password"
            }
            className="text-indigo inline-flex min-h-11 items-center text-xs font-extrabold hover:underline"
            tabIndex={0}
          >
            Quên mật khẩu?
          </Link>
        }
      />

      <Button
        variant="primary"
        size="lg"
        className="mt-1.5 min-h-[54px] w-full border-0"
        type="submit"
        disabled={isSubmitDisabled}
        aria-busy={isSubmitting}
      >
        <span>
          {isSubmitting
            ? "Đang xác thực..."
            : isBlockedByCooldown
              ? `Chờ ${cooldownSeconds}s`
              : "Đăng nhập"}
        </span>
        {isSubmitting ? (
          <span
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ArrowRight size={18} aria-hidden="true" />
        )}
      </Button>
    </form>
  );
}

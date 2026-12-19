"use client";

import { ArrowRight, MailCheck, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import type { useRegisterForm } from "./use-register-form";

export function RegistrationOtpForm({
  form,
}: {
  form: ReturnType<typeof useRegisterForm>;
}) {
  const {
    pending,
    expiresIn,
    values,
    onVerify,
    serverError,
    otpError,
    notice,
    otpRef,
    otp,
    changeOtp,
    verifyCooldown,
    resend,
    resendCooldown,
    changeEmail,
  } = form;
  const busy = pending !== null;
  const minutes = Math.floor(expiresIn / 60);
  const seconds = String(expiresIn % 60).padStart(2, "0");

  return (
    <section className="grid gap-4" aria-labelledby="registration-otp-title">
      <ol
        className="m-0 flex list-none items-center gap-2 p-0 text-xs font-extrabold"
        aria-label="Tiến trình đăng ký"
      >
        <li className="text-success-ink inline-flex items-center gap-1.5">
          <span className="bg-mint grid size-5 place-items-center rounded-full text-[11px] font-black">
            ✓
          </span>
          Thông tin
        </li>
        <li className="bg-line h-px flex-1" aria-hidden="true" />
        <li
          className="text-indigo-deep inline-flex items-center gap-1.5"
          aria-current="step"
        >
          <span className="bg-indigo grid size-5 place-items-center rounded-full text-[11px] font-black text-white">
            2
          </span>
          Xác minh email
        </li>
      </ol>
      <div className="grid justify-items-center gap-1.5 text-center">
        <span className="bg-lavender-wash text-indigo-deep grid size-12 place-items-center rounded-full">
          <MailCheck size={28} aria-hidden="true" />
        </span>
        <h2
          id="registration-otp-title"
          className="font-display text-ink m-0 text-xl font-black"
        >
          Kiểm tra hộp thư của bạn
        </h2>
        <p className="text-text-muted m-0 text-sm font-semibold">
          Nếu email có thể đăng ký, mã gồm 6 chữ số đã được gửi đến{" "}
          <strong className="text-ink">{values.email}</strong>.
        </p>
      </div>
      <form className="grid gap-4" onSubmit={onVerify} noValidate>
        {serverError && !otpError && (
          <div
            className="rounded-card-sm bg-danger-soft text-danger-ink border border-[rgba(192,57,43,0.22)] px-3.5 py-3 text-sm font-semibold"
            role="alert"
          >
            <p className="m-0">{serverError.message}</p>
          </div>
        )}
        {notice && (
          <p
            className="rounded-card-sm border-mint bg-mint/55 text-success-ink m-0 border px-3.5 py-2.5 text-sm font-bold"
            role="status"
          >
            {notice}
          </p>
        )}
        <div className="grid gap-1.5">
          <label
            htmlFor="registration-otp-code"
            className="text-ink text-sm font-extrabold"
          >
            Mã xác minh
          </label>
          <Input
            ref={otpRef}
            id="registration-otp-code"
            className="text-center text-xl font-black tracking-[0.35em]"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={otp}
            onChange={(event) => changeOtp(event.target.value)}
            placeholder="000000"
            required
            disabled={busy || verifyCooldown > 0}
            aria-invalid={!!otpError}
            aria-describedby={
              otpError ? "registration-otp-error" : "registration-otp-help"
            }
          />
          {otpError ? (
            <small
              className="text-danger text-xs font-bold"
              id="registration-otp-error"
              role="alert"
            >
              {otpError}
            </small>
          ) : (
            <small
              className="text-text-muted text-xs font-semibold"
              id="registration-otp-help"
            >
              Bạn có thể dán toàn bộ mã từ email vào đây.
            </small>
          )}
        </div>
        <div className="text-text-muted text-center text-xs font-bold">
          {expiresIn > 0 ? (
            <span role="timer" aria-live="off">
              Mã còn hiệu lực trong{" "}
              <strong className="text-ink font-black tabular-nums">
                {minutes}:{seconds}
              </strong>
            </span>
          ) : (
            <span role="status" className="text-danger-ink">
              Mã đã hết hạn. Hãy yêu cầu mã mới.
            </span>
          )}
        </div>
        <Button
          variant="primary"
          size="lg"
          className="mt-1.5 min-h-[54px] w-full border-0"
          type="submit"
          disabled={busy || verifyCooldown > 0 || expiresIn === 0}
          aria-busy={pending === "verify"}
        >
          <span>
            {pending === "verify"
              ? "Đang xác minh..."
              : verifyCooldown
                ? `Thử lại sau ${verifyCooldown}s`
                : "Xác minh tài khoản"}
          </span>
          {pending === "verify" ? (
            <span
              className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : (
            <ArrowRight size={18} aria-hidden="true" />
          )}
        </Button>
        <div className="text-text-muted flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span>Chưa thấy email? Kiểm tra cả mục thư rác nhé.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void resend()}
            disabled={busy || resendCooldown > 0}
          >
            <RotateCcw size={14} aria-hidden="true" />
            {pending === "resend"
              ? "Đang gửi..."
              : resendCooldown
                ? `Gửi lại sau ${resendCooldown}s`
                : "Gửi lại mã"}
          </Button>
        </div>
        <button
          className="text-indigo inline-flex min-h-11 cursor-pointer items-center justify-self-center text-xs font-extrabold hover:underline disabled:opacity-50"
          type="button"
          onClick={changeEmail}
          disabled={busy}
        >
          ← Dùng email khác
        </button>
      </form>
    </section>
  );
}

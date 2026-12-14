"use client";

import { ArrowRight, KeyRound, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { cn } from "@/lib/cn";
import { AuthField } from "../session/components/auth-field";
import { PasswordChecklist } from "../session/components/password-checklist";
import { useForgotPasswordForm } from "./use-forgot-password-form";

export function ForgotPasswordForm() {
  const {
    emailRef,
    otpRef,
    passwordRef,
    confirmationRef,
    email,
    otp,
    password,
    confirmation,
    visible,
    confirmationVisible,
    stage,
    error,
    fieldError,
    confirmationError,
    pending,
    sendCooldown,
    verifyCooldown,
    expiresIn,
    passwordRules,
    submit,
    send,
    restart,
    changeEmail,
    changeOtp,
    changePassword,
    changeConfirmation,
    togglePassword,
    toggleConfirmation,
  } = useForgotPasswordForm();
  const clock = `${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, "0")}`;

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <ol
        className="m-0 flex list-none items-center gap-2 p-0 text-xs font-extrabold"
        aria-label="Khôi phục tài khoản"
      >
        <li
          className={cn(
            "inline-flex items-center gap-1.5",
            stage === "email" ? "text-indigo-deep" : "text-success-ink"
          )}
          aria-current={stage === "email" ? "step" : undefined}
        >
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full text-[11px] font-black",
              stage === "email"
                ? "bg-indigo text-white"
                : "bg-mint text-success-ink"
            )}
          >
            1
          </span>
          Email
        </li>
        <li className="bg-line h-px flex-1" aria-hidden="true" />
        <li
          className={cn(
            "inline-flex items-center gap-1.5",
            stage === "otp"
              ? "text-indigo-deep"
              : stage === "password"
                ? "text-success-ink"
                : "text-text-muted"
          )}
          aria-current={stage === "otp" ? "step" : undefined}
        >
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full text-[11px] font-black",
              stage === "otp"
                ? "bg-indigo text-white"
                : stage === "password"
                  ? "bg-mint text-success-ink"
                  : "bg-line text-text-muted"
            )}
          >
            2
          </span>
          OTP
        </li>
        <li className="bg-line h-px flex-1" aria-hidden="true" />
        <li
          className={cn(
            "inline-flex items-center gap-1.5",
            stage === "password" ? "text-indigo-deep" : "text-text-muted"
          )}
          aria-current={stage === "password" ? "step" : undefined}
        >
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full text-[11px] font-black",
              stage === "password"
                ? "bg-indigo text-white"
                : "bg-line text-text-muted"
            )}
          >
            3
          </span>
          Mật khẩu mới
        </li>
      </ol>

      {error && (
        <div
          className="rounded-card-sm bg-danger-soft text-danger-ink border border-[rgba(192,57,43,0.22)] px-3.5 py-3 text-sm font-semibold"
          role="alert"
        >
          <p className="m-0">{error.message}</p>
        </div>
      )}

      {stage === "email" ? (
        <AuthField
          id="reset-email"
          inputRef={emailRef}
          name="email"
          label="Email tài khoản"
          type="email"
          value={email}
          onChange={(event) => changeEmail(event.target.value)}
          placeholder="ban@example.com"
          autoComplete="email"
          maxLength={254}
          required
          disabled={pending}
          error={fieldError}
          helperText="Nếu email đã có tài khoản được xác minh, bạn sẽ nhận được mã OTP."
        />
      ) : stage === "otp" ? (
        <>
          <div className="grid justify-items-center gap-1.5 text-center">
            <span className="bg-lavender-wash text-indigo-deep grid size-12 place-items-center rounded-full">
              <MailCheck size={26} aria-hidden="true" />
            </span>
            <h2 className="font-display text-ink m-0 text-xl font-black">
              Xác minh email của bạn
            </h2>
            <p className="text-text-muted m-0 text-sm font-semibold">
              Nếu tài khoản đủ điều kiện, mã gồm 6 số sẽ được gửi đến{" "}
              <strong className="text-ink">{email}</strong>. Hãy kiểm tra cả thư
              rác.
            </p>
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor="reset-otp"
              className="text-ink text-sm font-extrabold"
            >
              Mã xác minh
            </label>
            <Input
              ref={otpRef}
              id="reset-otp"
              name="otp"
              className="text-center text-xl font-black tracking-[0.35em]"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={otp}
              onChange={(event) => changeOtp(event.target.value)}
              placeholder="000000"
              required
              disabled={pending || verifyCooldown > 0}
              aria-invalid={!!fieldError}
              aria-describedby={fieldError ? "reset-otp-error" : undefined}
            />
            {fieldError && (
              <small
                id="reset-otp-error"
                className="text-danger text-xs font-bold"
                role="alert"
              >
                {fieldError}
              </small>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="grid justify-items-center gap-1.5 text-center">
            <span className="bg-lavender-wash text-indigo-deep grid size-12 place-items-center rounded-full">
              <KeyRound size={26} aria-hidden="true" />
            </span>
            <h2 className="font-display text-ink m-0 text-xl font-black">
              Chọn mật khẩu mới
            </h2>
            <p className="text-text-muted m-0 text-sm font-semibold">
              Chọn một mật khẩu khác mật khẩu hiện tại. Sau khi cập nhật, các
              phiên đăng nhập cũ sẽ được thu hồi.
            </p>
          </div>
          <AuthField
            id="reset-new-password"
            inputRef={passwordRef}
            name="newPassword"
            label="Mật khẩu mới"
            type="password"
            value={password}
            onChange={(event) => changePassword(event.target.value)}
            placeholder="Một cụm từ dài, dễ nhớ"
            autoComplete="new-password"
            required
            disabled={pending}
            showPasswordToggle
            isPasswordVisible={visible}
            onTogglePassword={togglePassword}
            error={fieldError}
            helperText="Ít nhất 15 ký tự, tối đa 72 byte UTF-8. Không bắt buộc phối hợp chữ, số hoặc ký tự đặc biệt."
          />
          <AuthField
            id="reset-confirm-password"
            inputRef={confirmationRef}
            name="confirmPassword"
            label="Nhập lại mật khẩu mới"
            type="password"
            value={confirmation}
            onChange={(event) => changeConfirmation(event.target.value)}
            placeholder="Xác nhận mật khẩu mới"
            autoComplete="new-password"
            required
            disabled={pending}
            showPasswordToggle
            isPasswordVisible={confirmationVisible}
            onTogglePassword={toggleConfirmation}
            error={confirmationError}
          />
          <PasswordChecklist rules={passwordRules}>
            Ký tự có dấu và emoji có thể chiếm nhiều byte.
          </PasswordChecklist>
        </>
      )}

      {stage !== "email" && (
        <div
          className="text-text-muted text-center text-xs font-bold"
          role="timer"
          aria-live="off"
        >
          {expiresIn > 0 ? (
            <>
              {stage === "otp" ? "Mã còn hiệu lực" : "Hoàn tất trong"}{" "}
              <strong className="text-ink font-black tabular-nums">
                {clock}
              </strong>
            </>
          ) : (
            <span className="text-danger-ink">
              Yêu cầu đã hết hạn. Hãy nhận OTP mới.
            </span>
          )}
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="mt-1.5 min-h-[54px] w-full border-0"
        type="submit"
        disabled={
          pending ||
          (stage === "email"
            ? sendCooldown > 0
            : verifyCooldown > 0 || expiresIn === 0)
        }
        aria-busy={pending}
      >
        <span>
          {pending
            ? "Đang xử lý..."
            : stage === "email"
              ? sendCooldown
                ? `Thử lại sau ${sendCooldown}s`
                : "Gửi mã xác minh"
              : verifyCooldown
                ? `Thử lại sau ${verifyCooldown}s`
                : stage === "otp"
                  ? "Xác minh mã OTP"
                  : "Cập nhật mật khẩu"}
        </span>
        {pending ? (
          <span
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ArrowRight size={18} aria-hidden="true" />
        )}
      </Button>

      {stage === "otp" && (
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void send()}
            disabled={pending || sendCooldown > 0}
          >
            {sendCooldown ? `Gửi lại sau ${sendCooldown}s` : "Gửi lại mã"}
          </Button>
        </div>
      )}
      {stage !== "email" && (
        <button
          className="text-indigo inline-flex min-h-11 cursor-pointer items-center justify-self-center text-xs font-extrabold hover:underline disabled:opacity-50"
          type="button"
          disabled={pending}
          onClick={restart}
        >
          {stage === "password" ? "← Nhận OTP mới" : "← Đổi địa chỉ email"}
        </button>
      )}
    </form>
  );
}

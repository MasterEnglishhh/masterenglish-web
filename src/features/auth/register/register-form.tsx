"use client";

import { ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthField } from "../session/components/auth-field";
import { PasswordChecklist } from "../session/components/password-checklist";
import { RegistrationOtpForm } from "./registration-otp-form";
import { useRegisterForm } from "./use-register-form";

export function RegisterForm() {
  const form = useRegisterForm();
  const {
    formRef,
    values,
    errors,
    passwordRules,
    showPassword,
    showConfirmation,
    changeField,
    onSubmit,
    togglePassword,
    toggleConfirmation,
    serverError,
    pending,
    sendCooldown,
  } = form;

  if (form.challenge) return <RegistrationOtpForm form={form} />;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4" noValidate>
      {serverError && (
        <div
          className="rounded-card-sm bg-danger-soft text-danger-ink border border-[rgba(192,57,43,0.22)] px-3.5 py-3 text-sm font-semibold"
          role="alert"
        >
          <p className="m-0">{serverError.message}</p>
        </div>
      )}
      <fieldset
        className="m-0 grid min-w-0 gap-4 border-0 p-0 disabled:opacity-70"
        disabled={pending !== null}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <AuthField
            id="register-last-name"
            name="lastName"
            label="Họ và tên đệm"
            value={values.lastName}
            onChange={(event) => changeField("lastName", event.target.value)}
            placeholder="Nguyễn Hoàng"
            autoComplete="family-name"
            maxLength={30}
            required
            error={errors.lastName}
          />
          <AuthField
            id="register-first-name"
            name="firstName"
            label="Tên"
            value={values.firstName}
            onChange={(event) => changeField("firstName", event.target.value)}
            placeholder="An"
            autoComplete="given-name"
            maxLength={30}
            required
            error={errors.firstName}
          />
        </div>

        <AuthField
          id="register-email"
          name="email"
          label="Email của bạn"
          type="email"
          value={values.email}
          onChange={(event) => changeField("email", event.target.value)}
          placeholder="ban@example.com"
          autoComplete="email"
          maxLength={254}
          required
          error={errors.email}
          helperText="Dùng email bạn thường xuyên truy cập."
        />

        <div className="grid gap-2">
          <AuthField
            id="register-password"
            name="password"
            label="Mật khẩu"
            type="password"
            value={values.password}
            onChange={(event) => changeField("password", event.target.value)}
            placeholder="Tạo mật khẩu của bạn"
            autoComplete="new-password"
            required
            error={errors.password}
            showPasswordToggle
            isPasswordVisible={showPassword}
            onTogglePassword={togglePassword}
          />
          <PasswordChecklist rules={passwordRules}>
            Có thể dùng một cụm từ dài, dễ nhớ. Ký tự có dấu và emoji có thể
            chiếm nhiều byte.
          </PasswordChecklist>
        </div>

        <AuthField
          id="register-confirm-password"
          name="confirmPassword"
          label="Nhập lại mật khẩu"
          type="password"
          value={values.confirmPassword}
          onChange={(event) =>
            changeField("confirmPassword", event.target.value)
          }
          placeholder="Nhập lại để chắc chắn nhé"
          autoComplete="new-password"
          required
          error={errors.confirmPassword}
          showPasswordToggle
          isPasswordVisible={showConfirmation}
          onTogglePassword={toggleConfirmation}
        />
      </fieldset>

      <div className="rounded-card-sm border-lavender-line bg-lavender-wash/70 text-indigo-deep flex items-start gap-2.5 border px-3.5 py-3 text-xs font-semibold">
        <Mail size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p className="m-0 grid gap-0.5">
          <strong className="text-ink font-extrabold">
            Chỉ còn một bước xác minh email.
          </strong>
          <span>
            Chúng tôi sẽ gửi mã gồm 6 chữ số, có hiệu lực trong 5 phút.
          </span>
        </p>
      </div>

      <Button
        variant="primary"
        size="lg"
        className="mt-1.5 min-h-[54px] w-full border-0"
        type="submit"
        disabled={pending !== null || sendCooldown > 0}
        aria-busy={pending === "register"}
      >
        <span>
          {pending === "register"
            ? "Đang gửi mã xác minh..."
            : sendCooldown
              ? `Thử lại sau ${sendCooldown}s`
              : "Tiếp tục và nhận mã xác minh"}
        </span>
        {pending === "register" ? (
          <span
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <ArrowRight size={18} aria-hidden="true" />
        )}
      </Button>

      <p className="text-text-muted m-0 flex items-center justify-center gap-1.5 text-center text-xs font-semibold">
        <ShieldCheck size={15} aria-hidden="true" className="shrink-0" />
        <span>Tài khoản chỉ được kích hoạt sau khi email được xác minh.</span>
      </p>
    </form>
  );
}

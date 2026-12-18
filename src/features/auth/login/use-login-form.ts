"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ApiError } from "@/lib/http/result";
import type { FormStatus, LoginCredentials } from "../session/model/auth.model";
import { getRoleHome, getSafeRedirectUrl } from "../session/model/redirect";
import { login } from "../session/session.api";
import { useAuthSession } from "../session/use-auth-session";
import { EMAIL_PATTERN } from "../shared/form-validation";
import { useCooldown } from "../shared/use-cooldown";

export interface UseLoginFormOptions {
  redirectTo?: string | null;
}

export function useLoginForm(options: UseLoginFormOptions = {}) {
  const router = useRouter();
  const { user, acceptLogin } = useAuthSession();

  useEffect(() => {
    if (user)
      router.replace(
        getSafeRedirectUrl(options.redirectTo, getRoleHome(user.roles))
      );
  }, [user, router, options.redirectTo]);

  const [values, setValues] = useState<LoginCredentials>({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof LoginCredentials, string>>
  >({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const cooldown = useCooldown(false);
  const cooldownSeconds = cooldown.secondsLeft("login");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function togglePasswordVisibility() {
    setIsPasswordVisible((prev) => !prev);
  }

  function handleFieldChange(field: keyof LoginCredentials, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }

    if (serverError && cooldownSeconds <= 0) {
      setServerError(null);
    }
  }

  function validate(
    data: LoginCredentials
  ): Partial<Record<keyof LoginCredentials, string>> {
    const newErrors: Partial<Record<keyof LoginCredentials, string>> = {};

    const trimmedEmail = data.email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Vui lòng nhập email của bạn.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      newErrors.email = "Email chưa đúng định dạng (ví dụ: ban@example.com).";
    }

    if (!data.password) {
      newErrors.password = "Vui lòng nhập mật khẩu.";
    }

    return newErrors;
  }

  async function performSubmit(credentialsToSubmit: LoginCredentials) {
    if (status === "submitting" || cooldownSeconds > 0) return;

    const validationErrors = validate(credentialsToSubmit);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatus("idle");

      if (validationErrors.email) {
        emailRef.current?.focus();
      } else if (validationErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setStatus("submitting");
    setServerError(null);

    const result = await login(credentialsToSubmit);

    if (result.ok) {
      setStatus("success");
      acceptLogin(result.data);
      // Trang đăng nhập cũ còn nằm ẩn trong DOM sau khi chuyển trang: không để mật khẩu ở lại trong ô nhập.
      setValues((prev) => ({ ...prev, password: "" }));
      return;
    }

    setStatus("error");
    setServerError(result.error);
    if (result.error.fieldErrors) {
      setErrors(result.error.fieldErrors);
      if (result.error.fieldErrors.email) emailRef.current?.focus();
      else if (result.error.fieldErrors.password) passwordRef.current?.focus();
    }

    cooldown.blockFor("login", result.error.retryAfterSeconds);

    if (result.error.code === "BAD_CREDENTIALS") {
      setValues((prev) => ({ ...prev, password: "" }));
      passwordRef.current?.focus();
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await performSubmit(values);
  }

  function retry() {
    if (status === "submitting" || cooldownSeconds > 0) return;
    void performSubmit(values);
  }

  return {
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
  };
}

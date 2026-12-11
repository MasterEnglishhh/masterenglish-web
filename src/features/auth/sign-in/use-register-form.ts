"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCountdownClock } from "./use-countdown-clock";
import { useRouter, useSearchParams } from "next/navigation";
import {
  registerAccount,
  resendRegistrationOtp,
  verifyRegistrationOtp,
} from "../session/auth-client";
import { checkPassword } from "../session/password-rules";
import {
  validateRegisterValues,
  type RegisterErrors,
  type RegisterField,
  type RegisterValues,
} from "./form-validation";
import { getSafeRedirectUrl } from "../session/redirect";
import type { AuthError, RegistrationChallenge } from "../session/auth";

type PendingAction = "register" | "verify" | "resend" | null;

export function useRegisterForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [values, setValues] = useState<RegisterValues>({
    lastName: "",
    firstName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [challenge, setChallenge] = useState<RegistrationChallenge | null>(
    null
  );
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [serverError, setServerError] = useState<AuthError | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const [resendAt, setResendAt] = useState(0);
  const [sendBlockedUntil, setSendBlockedUntil] = useState(0);
  const [verifyBlockedUntil, setVerifyBlockedUntil] = useState(0);
  const { remaining, syncNow } = useCountdownClock(
    !!challenge,
    Math.max(sendBlockedUntil, verifyBlockedUntil)
  );

  const passwordRules = checkPassword(values.password).rules;

  useEffect(() => {
    if (challenge) otpRef.current?.focus();
  }, [challenge]);

  // Ô OTP bị khóa trong lúc gửi nên chỉ focus được sau khi `pending` về null.
  const refocusOtp = useRef(false);
  useEffect(() => {
    if (!pending && refocusOtp.current) {
      refocusOtp.current = false;
      otpRef.current?.focus();
    }
  }, [pending]);

  const sendCooldown = remaining(sendBlockedUntil);
  const resendCooldown = remaining(Math.max(resendAt, sendBlockedUntil));
  const verifyCooldown = remaining(verifyBlockedUntil);
  const expiresIn = challenge ? remaining(Date.parse(challenge.expiresAt)) : 0;

  function changeField(field: RegisterField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === "password" ? { confirmPassword: undefined } : {}),
    }));
    if (!sendCooldown) setServerError(null);
  }

  function acceptChallenge(next: RegistrationChallenge) {
    const time = syncNow();
    setChallenge(next);
    setResendAt(time + next.resendAfterSeconds * 1000);
    setOtp("");
    setOtpError("");
    setServerError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || sendCooldown) return;
    const nextErrors = validateRegisterValues(values);
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0] as
      RegisterField | undefined;
    if (firstInvalid) {
      const input = formRef.current?.elements.namedItem(firstInvalid);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    submitting.current = true;
    setPending("register");
    setServerError(null);
    try {
      const result = await registerAccount(values);
      if (result.success) {
        acceptChallenge(result.challenge);
        setValues((previous) => ({
          ...previous,
          email: previous.email.trim(),
          password: "",
          confirmPassword: "",
        }));
      } else {
        setServerError(result.error);
        if (result.error.fieldViolations)
          setErrors(result.error.fieldViolations);
        if (result.error.code === "PASSWORD_REJECTED")
          setErrors((previous) => ({
            ...previous,
            password: result.error.message,
          }));
        if (result.error.retryAfterSeconds) {
          const time = syncNow();
          setSendBlockedUntil(time + result.error.retryAfterSeconds * 1000);
        }
      }
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  async function onVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge || submitting.current || verifyCooldown) return;
    setOtpError("");
    setServerError(null);
    if (!/^[0-9]{6}$/.test(otp)) {
      setOtpError("Vui lòng nhập đủ 6 chữ số trong email.");
      otpRef.current?.focus();
      return;
    }
    if (!expiresIn) {
      setOtpError("Mã đã hết hạn. Vui lòng yêu cầu mã mới.");
      return;
    }
    submitting.current = true;
    setPending("verify");
    try {
      const result = await verifyRegistrationOtp({
        registrationId: challenge.registrationId,
        email: values.email,
        otp,
      });
      if (result.success) {
        const redirect = getSafeRedirectUrl(searchParams.get("redirect"));
        router.replace(
          `/login?registered=1&redirect=${encodeURIComponent(redirect)}`
        );
      } else {
        setServerError(result.error);
        if (
          result.error.code === "OTP_INVALID" ||
          result.error.code === "OTP_EXPIRED" ||
          result.error.fieldViolations?.otp
        ) {
          setOtpError(
            result.error.fieldViolations?.otp ?? result.error.message
          );
          setOtp("");
          refocusOtp.current = true;
        }
        if (result.error.retryAfterSeconds) {
          const time = syncNow();
          setVerifyBlockedUntil(time + result.error.retryAfterSeconds * 1000);
        }
      }
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  async function resend() {
    if (!challenge || submitting.current || resendCooldown) return;
    submitting.current = true;
    setPending("resend");
    setServerError(null);
    setNotice("");
    try {
      const result = await resendRegistrationOtp({
        registrationId: challenge.registrationId,
        email: values.email,
      });
      if (result.success) {
        acceptChallenge(result.challenge);
        setNotice(result.challenge.message);
      } else {
        setServerError(result.error);
        if (result.error.retryAfterSeconds) {
          const time = syncNow();
          setSendBlockedUntil(time + result.error.retryAfterSeconds * 1000);
        }
      }
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  function changeEmail() {
    if (submitting.current) return;
    setChallenge(null);
    setOtp("");
    setOtpError("");
    setServerError(null);
    setNotice("");
    // Server-side limits survive changing email or starting a new request.
  }

  return {
    formRef,
    otpRef,
    values,
    errors,
    passwordRules,
    showPassword,
    showConfirmation,
    challenge,
    otp,
    otpError,
    serverError,
    notice,
    pending,
    sendCooldown,
    resendCooldown,
    verifyCooldown,
    expiresIn,
    changeField,
    onSubmit,
    onVerify,
    resend,
    changeEmail,
    changeOtp: (value: string) => {
      setOtp(value.replace(/[^0-9]/g, "").slice(0, 6));
      setOtpError("");
    },
    togglePassword: () => setShowPassword((value) => !value),
    toggleConfirmation: () => setShowConfirmation((value) => !value),
  };
}

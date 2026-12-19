"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ApiError } from "@/lib/http/result";
import type { RegistrationChallenge } from "../session/model/auth.model";
import { checkPassword } from "../session/model/password-rules";
import { getSafeRedirectUrl } from "../session/model/redirect";
import {
  registerAccount,
  resendRegistrationOtp,
  verifyRegistrationOtp,
} from "../session/registration.api";
import {
  validateRegisterValues,
  type RegisterErrors,
  type RegisterField,
  type RegisterValues,
} from "../shared/form-validation";
import { useCooldown } from "../shared/use-cooldown";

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
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<PendingAction>(null);
  const cooldown = useCooldown(!!challenge);

  const passwordRules = checkPassword(values.password).rules;

  useEffect(() => {
    if (challenge) otpRef.current?.focus();
  }, [challenge]);

  const refocusOtp = useRef(false);
  useEffect(() => {
    if (!pending && refocusOtp.current) {
      refocusOtp.current = false;
      otpRef.current?.focus();
    }
  }, [pending]);

  const sendCooldown = cooldown.secondsLeft("send");
  const resendCooldown = cooldown.secondsLeft("resend", "send");
  const verifyCooldown = cooldown.secondsLeft("verify");
  const expiresIn = challenge
    ? cooldown.secondsUntil(Date.parse(challenge.expiresAt))
    : 0;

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
    cooldown.blockFor("resend", next.resendAfterSeconds);
    setChallenge(next);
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
      if (result.ok) {
        acceptChallenge(result.data);
        setValues((previous) => ({
          ...previous,
          email: previous.email.trim(),
          password: "",
          confirmPassword: "",
        }));
      } else {
        setServerError(result.error);
        if (result.error.fieldErrors) setErrors(result.error.fieldErrors);
        if (result.error.code === "PASSWORD_REJECTED") {
          setErrors((previous) => ({
            ...previous,
            password: result.error.message,
          }));
        }
        cooldown.blockFor("send", result.error.retryAfterSeconds);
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
      if (result.ok) {
        const redirect = getSafeRedirectUrl(searchParams.get("redirect"));
        router.replace(
          `/login?registered=1&redirect=${encodeURIComponent(redirect)}`
        );
      } else {
        setServerError(result.error);
        if (
          result.error.code === "OTP_INVALID" ||
          result.error.code === "OTP_EXPIRED" ||
          result.error.fieldErrors?.otp
        ) {
          setOtpError(result.error.fieldErrors?.otp ?? result.error.message);
          setOtp("");
          refocusOtp.current = true;
        }
        cooldown.blockFor("verify", result.error.retryAfterSeconds);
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
      if (result.ok) {
        acceptChallenge(result.data);
        setNotice(result.data.message);
      } else {
        setServerError(result.error);
        cooldown.blockFor("send", result.error.retryAfterSeconds);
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

import type { ApiResult } from "@/lib/http/result";
import { postAuth } from "@/lib/session";
import {
  passwordResetChallengeSchema,
  passwordResetGrantSchema,
  type PasswordResetChallenge,
  type PasswordResetGrant,
} from "./model/auth.model";
import { authNetworkError, readAuthActionError } from "./session.api";

function invalidResetResponse<T = never>(status: number): ApiResult<T> {
  return {
    ok: false,
    error: {
      code: "INVALID_RESPONSE",
      message: "Không thể xác nhận yêu cầu đặt lại mật khẩu. Vui lòng thử lại.",
      status,
      retryable: true,
    },
  };
}

export async function requestPasswordReset(
  email: string
): Promise<ApiResult<PasswordResetChallenge>> {
  try {
    const res = await postAuth("password/forgot", { email: email.trim() });
    if (!res.ok) return { ok: false, error: await readAuthActionError(res) };
    const data: unknown = await res.json().catch(() => null);
    const parsed = passwordResetChallengeSchema.safeParse(data);
    if (!parsed.success) return invalidResetResponse(res.status);
    return { ok: true, data: parsed.data };
  } catch {
    return authNetworkError();
  }
}

export async function verifyPasswordResetOtp(input: {
  challengeId: string;
  email: string;
  otp: string;
}): Promise<ApiResult<PasswordResetGrant>> {
  try {
    const res = await postAuth("password/verify", {
      ...input,
      email: input.email.trim(),
    });
    if (!res.ok) return { ok: false, error: await readAuthActionError(res) };
    const data: unknown = await res.json().catch(() => null);
    const parsed = passwordResetGrantSchema.safeParse(data);
    if (!parsed.success) return invalidResetResponse(res.status);
    return { ok: true, data: parsed.data };
  } catch {
    return authNetworkError();
  }
}

export async function resetPassword(input: {
  email: string;
  resetToken: string;
  newPassword: string;
}): Promise<ApiResult<void>> {
  try {
    const res = await postAuth("password/reset", {
      ...input,
      email: input.email.trim(),
    });
    if (!res.ok) return { ok: false, error: await readAuthActionError(res) };
    return { ok: true, data: undefined };
  } catch {
    return authNetworkError();
  }
}

import type { ApiResult } from "@/lib/http/result";
import { postAuth } from "@/lib/session";
import {
  registrationChallengeSchema,
  type RegisterCredentials,
  type RegistrationChallenge,
  type RegistrationIdentity,
} from "./model/auth.model";
import { authNetworkError, readAuthActionError } from "./session.api";

async function requestRegistrationChallenge(
  path: string,
  payload: object
): Promise<ApiResult<RegistrationChallenge>> {
  try {
    const res = await postAuth(path, payload);
    if (!res.ok) return { ok: false, error: await readAuthActionError(res) };
    const data: unknown = await res.json().catch(() => null);
    const parsed = registrationChallengeSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        error: {
          code: "INVALID_RESPONSE",
          message: "Không thể xác nhận lượt đăng ký. Vui lòng thử lại.",
          status: res.status,
          retryable: true,
        },
      };
    }
    return { ok: true, data: parsed.data };
  } catch {
    return authNetworkError();
  }
}

export function registerAccount(
  credentials: RegisterCredentials
): Promise<ApiResult<RegistrationChallenge>> {
  return requestRegistrationChallenge("register", {
    email: credentials.email.trim(),
    firstName: credentials.firstName.trim(),
    lastName: credentials.lastName.trim(),
    password: credentials.password,
  });
}

export function resendRegistrationOtp(
  identity: RegistrationIdentity
): Promise<ApiResult<RegistrationChallenge>> {
  return requestRegistrationChallenge("register/resend", {
    ...identity,
    email: identity.email.trim(),
  });
}

export async function verifyRegistrationOtp(
  identity: RegistrationIdentity & { otp: string }
): Promise<ApiResult<void>> {
  try {
    const res = await postAuth("register/verify", {
      ...identity,
      email: identity.email.trim(),
    });
    if (!res.ok) return { ok: false, error: await readAuthActionError(res) };
    return { ok: true, data: undefined };
  } catch {
    return authNetworkError();
  }
}

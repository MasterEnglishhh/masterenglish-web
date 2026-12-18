import { readProblem, retryAfterSeconds } from "@/lib/http/http";
import type { ApiError, ApiResult } from "@/lib/http/result";
import {
  createRequestOptions,
  fetchCsrfToken,
  postAuth,
  refreshSession,
  waitForRefresh,
  withAuthLock,
} from "@/lib/session";
import {
  isAuthUser,
  type AuthUser,
  type LoginCredentials,
} from "./model/auth.model";

export { fetchCsrfToken, refreshSession };

let profileRequest: Promise<AuthUser | null> | null = null;

const FIELD_LABELS: Record<string, string> = {
  firstName: "Vui lòng nhập tên hợp lệ (tối đa 30 ký tự).",
  lastName: "Vui lòng nhập họ và tên đệm hợp lệ (tối đa 30 ký tự).",
  email: "Vui lòng nhập email hợp lệ.",
  otp: "Vui lòng nhập đủ 6 chữ số.",
  password: "Vui lòng kiểm tra lại mật khẩu.",
  newPassword: "Vui lòng kiểm tra lại mật khẩu mới.",
};

export function authNetworkError<T = never>(): ApiResult<T> {
  return {
    ok: false,
    error: {
      code: "NETWORK_ERROR",
      message:
        "Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.",
      status: 0,
      retryable: true,
    },
  };
}

export async function readAuthActionError(res: Response): Promise<ApiError> {
  const problem = await readProblem(res);
  const seconds = retryAfterSeconds(res.headers.get("Retry-After"));
  const fieldErrors: Record<string, string> = {};
  if (Array.isArray(problem?.errors)) {
    for (const violation of problem.errors) {
      if (
        violation &&
        typeof violation.field === "string" &&
        FIELD_LABELS[violation.field]
      ) {
        fieldErrors[violation.field] = FIELD_LABELS[violation.field];
      }
    }
  }
  return {
    code: problem?.code ?? "SERVICE_UNAVAILABLE",
    message:
      res.status >= 500
        ? "Chưa thể hoàn tất yêu cầu. Vui lòng thử lại sau."
        : (problem?.detail ?? "Không thể hoàn tất yêu cầu. Vui lòng thử lại."),
    status: res.status,
    retryable: res.status >= 500 || res.status === 403 || res.status === 429,
    ...(res.status === 429 ? { retryAfterSeconds: seconds ?? 60 } : {}),
    ...(Object.keys(fieldErrors).length ? { fieldErrors } : {}),
  };
}

export async function login(
  credentials: LoginCredentials
): Promise<ApiResult<AuthUser>> {
  try {
    // Đợi lần kiểm tra phiên trước kết thúc trước khi ghi đè cookie phiên mới.
    await profileRequest?.catch(() => null);
    const res = await withAuthLock(() =>
      postAuth("login", {
        email: credentials.email.trim().toLowerCase(),
        password: credentials.password,
      })
    );

    if (res.ok) {
      const data: unknown = await res.json().catch(() => null);
      const user = isAuthUser(data) ? data : await getCurrentUser();
      if (user) return { ok: true, data: user };
      return {
        ok: false,
        error: {
          code: "SESSION_UNAVAILABLE",
          message: "Không thể xác nhận phiên đăng nhập. Vui lòng thử lại.",
          status: res.status,
          retryable: true,
        },
      };
    }

    const problem = await readProblem(res);
    if (res.status === 401) {
      return {
        ok: false,
        error: {
          code: "BAD_CREDENTIALS",
          message: "Email hoặc mật khẩu không chính xác.",
          status: 401,
          retryable: false,
        },
      };
    }
    if (res.status === 429) {
      const seconds = retryAfterSeconds(res.headers.get("Retry-After")) ?? 60;
      return {
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message: `Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ ${seconds} giây trước khi thử lại.`,
          retryAfterSeconds: seconds,
          status: 429,
          retryable: true,
        },
      };
    }
    if (res.status === 400 && problem?.code === "VALIDATION_ERROR") {
      const fieldErrors: Record<string, string> = {};
      if (Array.isArray(problem.errors)) {
        for (const violation of problem.errors) {
          if (violation?.field === "email" || violation?.field === "password") {
            fieldErrors[violation.field] =
              violation.field === "email"
                ? "Vui lòng nhập email hợp lệ."
                : "Vui lòng nhập mật khẩu.";
          }
        }
      }
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Vui lòng kiểm tra lại thông tin đăng nhập.",
          status: 400,
          retryable: false,
          fieldErrors,
        },
      };
    }
    return {
      ok: false,
      error: {
        code: res.status === 403 ? "FORBIDDEN" : "SERVICE_UNAVAILABLE",
        message:
          res.status === 403
            ? "Phiên bảo mật không hợp lệ hoặc đã hết hạn. Vui lòng thử lại."
            : "Dịch vụ đăng nhập đang gián đoạn. Vui lòng thử lại sau.",
        retryable: true,
        status: res.status,
      },
    };
  } catch {
    return authNetworkError();
  }
}

/** `null` nghĩa là chưa đăng nhập; lỗi mạng/máy chủ sẽ throw để UI phân biệt với đăng xuất. */
export function getCurrentUser(): Promise<AuthUser | null> {
  if (!profileRequest) {
    profileRequest = (async () => {
      const fetchProfile = async () => {
        const { options, cleanup } = createRequestOptions();
        try {
          const res = await fetch("/api/v1/users/me", options);
          if (res.status === 401) return { status: 401 as const, data: null };
          if (!res.ok)
            throw new Error("Không thể tải tài khoản. Vui lòng thử lại.");
          const data: unknown = await res.json();
          if (!isAuthUser(data))
            throw new Error("Thông tin tài khoản không hợp lệ.");
          return { status: res.status, data };
        } finally {
          cleanup();
        }
      };

      let outcome = await fetchProfile();
      if (outcome.status === 401) {
        if (!(await refreshSession())) return null;
        outcome = await fetchProfile();
      }
      if (outcome.status === 401) return null;
      return outcome.data;
    })().finally(() => {
      profileRequest = null;
    });
  }
  return profileRequest;
}

export async function logout(): Promise<boolean> {
  try {
    // Thu hồi refresh token mới nhất và chờ lượt refresh đang chạy để tránh khôi phục cookie.
    await profileRequest?.catch(() => null);
    await waitForRefresh();
    const res = await withAuthLock(() => postAuth("logout"));
    return res.ok;
  } catch {
    return false;
  }
}

import type { HttpOutcome } from "./http";

export interface ApiError {
  code: string;
  message: string;
  status: number;
  retryable: boolean;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number;
}

export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; error: ApiError };

export interface ToApiResultOptions {
  fieldLabels?: Record<string, string>;
  fallback5xxMessage?: string;
  statusMessages?: Partial<Record<number, string>>;
}

function defaultCodeForStatus(status: number): string {
  if (status === 401) return "UNAUTHENTICATED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 429) return "RATE_LIMITED";
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status >= 500) return "SERVER_ERROR";
  return status === 0 ? "NETWORK_ERROR" : "HTTP_ERROR";
}

function resolveHttpMessage(
  status: number,
  problem: { code?: string; detail?: string } | null,
  retryAfterSeconds: number | null,
  options?: ToApiResultOptions
): string {
  if (problem?.code === "INVALID_RESPONSE") {
    return "Dữ liệu máy chủ chưa hợp lệ. Vui lòng thử lại sau.";
  }
  const custom = options?.statusMessages?.[status];
  if (custom) return custom;
  if (status === 401)
    return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  if (status === 403)
    return problem?.detail ?? "Bạn chưa có quyền thực hiện thao tác này.";
  if (status === 404) return "Nội dung hoặc dịch vụ này chưa khả dụng.";
  if (status === 409)
    return "Dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.";
  if (status === 429) {
    return retryAfterSeconds
      ? `Vui lòng chờ ${retryAfterSeconds} giây rồi thử lại.`
      : "Bạn thao tác quá nhanh. Vui lòng chờ rồi thử lại.";
  }
  if (status >= 400 && status < 500 && problem?.detail) {
    return problem.detail;
  }
  return (
    options?.fallback5xxMessage ??
    "Dịch vụ đang gián đoạn. Vui lòng thử lại sau."
  );
}

export function toApiResult<T>(
  outcome: HttpOutcome<T>,
  options?: ToApiResultOptions
): ApiResult<T> {
  if (outcome.ok) return { ok: true, data: outcome.data };

  const { reason, status, problem, retryAfterSeconds } = outcome;
  if (reason === "csrf") {
    return {
      ok: false,
      error: {
        code: problem?.code ?? "CSRF_ERROR",
        status: 403,
        retryable: true,
        message:
          options?.statusMessages?.[403] ??
          "Không thể xác nhận phiên bảo mật. Vui lòng thử lại.",
      },
    };
  }
  if (reason === "session") {
    return {
      ok: false,
      error: {
        code: problem?.code ?? "UNAUTHENTICATED",
        status: 401,
        retryable: false,
        message:
          options?.statusMessages?.[401] ??
          "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      },
    };
  }
  if (reason === "network") {
    return {
      ok: false,
      error: {
        code: problem?.code ?? "NETWORK_ERROR",
        status: 0,
        retryable: true,
        message:
          "Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.",
      },
    };
  }

  const fieldErrors: Record<string, string> = {};
  if (options?.fieldLabels) {
    for (const violation of problem?.errors ?? []) {
      const label = options.fieldLabels[violation.field];
      if (label) fieldErrors[violation.field] = label;
    }
  }

  const invalidResponse = problem?.code === "INVALID_RESPONSE";
  return {
    ok: false,
    error: {
      code: problem?.code ?? defaultCodeForStatus(status),
      status,
      retryable:
        status === 429 || status >= 500 || status === 0 || invalidResponse,
      message: resolveHttpMessage(status, problem, retryAfterSeconds, options),
      ...(Object.keys(fieldErrors).length ? { fieldErrors } : {}),
      ...(retryAfterSeconds != null ? { retryAfterSeconds } : {}),
    },
  };
}

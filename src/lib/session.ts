/**
 * Phiên đăng nhập dùng chung cho mọi client: CSRF, làm mới phiên và khoá giữa các tab.
 * File này được `node --test` chạy trực tiếp nên chỉ import tương đối kèm đuôi `.ts`.
 */

export interface CsrfPayload {
  headerName: string;
  token: string;
}

export const sessionIdentity: { userId: string | null } = { userId: null };

function buildTimeoutSignal(
  signal?: AbortSignal,
  timeoutMs = 30_000
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    const timeoutError = new Error("Request timed out");
    timeoutError.name = "TimeoutError";
    controller.abort(timeoutError);
  }, timeoutMs);
  if (typeof (timer as { unref?: () => void }).unref === "function") {
    (timer as { unref: () => void }).unref();
  }
  const onAbort = () => {
    clearTimeout(timer);
    controller.abort(signal?.reason);
  };
  if (signal) {
    if (signal.aborted) {
      onAbort();
    } else {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  }
  const cleanup = () => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  };
  controller.signal.addEventListener("abort", cleanup, { once: true });
  return { signal: controller.signal, cleanup };
}

export function createRequestOptions(signal?: AbortSignal, timeoutMs = 30_000) {
  const timeout = buildTimeoutSignal(signal, timeoutMs);
  return {
    options: {
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: { Accept: "application/json, application/problem+json" },
      signal: timeout.signal,
    } satisfies RequestInit,
    cleanup: timeout.cleanup,
  };
}

export function requestOptions(signal?: AbortSignal, timeoutMs = 30_000) {
  return createRequestOptions(signal, timeoutMs).options;
}

let csrfRequest: Promise<CsrfPayload | null> | null = null;
let refreshRequest: Promise<boolean> | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("XSRF-TOKEN="));
  if (!cookie) return null;
  try {
    return decodeURIComponent(cookie.slice("XSRF-TOKEN=".length)) || null;
  } catch {
    return null;
  }
}

export async function withAuthLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return await navigator.locks.request("masterenglish-auth", operation);
  }
  return operation();
}

export function fetchCsrfToken(): Promise<CsrfPayload | null> {
  if (!csrfRequest) {
    csrfRequest = (async () => {
      const { options, cleanup } = createRequestOptions();
      try {
        const res = await fetch("/api/v1/auth/csrf", options);
        if (!res.ok) return null;
        const data = (await res.json()) as Partial<CsrfPayload>;
        if (
          data.headerName === "X-XSRF-TOKEN" &&
          typeof data.token === "string" &&
          data.token
        ) {
          // A response may set the cookie more than once while renewing CSRF.
          // Use the final browser cookie, which the next request will send.
          return {
            headerName: data.headerName,
            token: readCsrfCookie() ?? data.token,
          };
        }
      } catch {
        // Never submit credentials with a missing or stale CSRF token.
      } finally {
        cleanup();
      }
      return null;
    })().finally(() => {
      csrfRequest = null;
    });
  }
  return csrfRequest;
}

export async function postAuth(path: string, body?: object): Promise<Response> {
  const actor = sessionIdentity.userId;
  const csrf = await fetchCsrfToken();
  if (!csrf)
    throw new Error("Không thể kết nối đến máy chủ bảo mật. Vui lòng thử lại.");
  // Backend dùng ACCESS_DENIED cho cả CSRF và quyền truy cập; không tự phát lại 403.
  const { options, cleanup } = createRequestOptions();
  try {
    return await fetch(`/api/v1/auth/${path}`, {
      ...options,
      method: "POST",
      headers: {
        ...options.headers,
        ...(path === "logout" && actor ? { "X-Session-User": actor } : {}),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        [csrf.headerName]: csrf.token,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } finally {
    cleanup();
  }
}

/** Single flight prevents rotating the same refresh token twice in one tab. */
export function refreshSession(): Promise<boolean> {
  if (!refreshRequest) {
    refreshRequest = withAuthLock(async () => {
      // Another tab may have rotated the shared cookies while we waited.
      if (typeof navigator !== "undefined" && navigator.locks) {
        const { options, cleanup } = createRequestOptions();
        let profile: Response;
        let payload: unknown = null;
        try {
          profile = await fetch("/api/v1/users/me", options);
          if (profile.ok && sessionIdentity.userId) {
            payload = await profile.json().catch(() => null);
          }
        } finally {
          cleanup();
        }
        if (profile.ok) {
          if (sessionIdentity.userId) {
            const activeId =
              typeof payload === "object" && payload !== null && "id" in payload
                ? (payload as { id?: unknown }).id
                : null;
            if (activeId !== sessionIdentity.userId) return false;
          }
          return true;
        }
        if (profile.status !== 401)
          throw new Error("Không thể kiểm tra phiên đăng nhập.");
      }
      const res = await postAuth("refresh");
      if (res.status === 401) return false;
      if (!res.ok)
        throw new Error("Không thể làm mới phiên đăng nhập. Vui lòng thử lại.");
      return true;
    }).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
}

/** Chờ lần làm mới đang bay (nếu có) xong, để thu hồi đúng token đã xoay. */
export async function waitForRefresh(): Promise<void> {
  await refreshRequest?.catch(() => false);
}

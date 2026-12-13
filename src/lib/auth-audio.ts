import { refreshSession, requestOptions, sessionIdentity } from "./session";

export type AuthAudioOutcome =
  | { ok: true; blob: Blob }
  | { ok: false; message: string };

/**
 * Tải audio qua API có xác thực cookie/session (tự làm mới phiên 1 lần khi gặp 401).
 */
export async function fetchAuthenticatedAudioBlob(
  path: string,
  signal?: AbortSignal
): Promise<AuthAudioOutcome> {
  if (
    !path.startsWith("/api/") ||
    /[\\\u0000-\u0020\u007f]/.test(path) ||
    !new URL(path, "https://masterenglish.local").pathname.startsWith("/api/")
  ) {
    return { ok: false, message: "Đường dẫn âm thanh không hợp lệ." };
  }

  const actor = sessionIdentity.userId;
  const doFetch = () => {
    const opts = requestOptions(signal, 30_000);
    return fetch(path, {
      ...opts,
      method: "GET",
      headers: { Accept: "audio/*, application/problem+json" },
    });
  };

  try {
    let res = await doFetch();
    if (res.status === 401 && sessionIdentity.userId === actor) {
      const refreshed = await refreshSession();
      if (refreshed) {
        res = await doFetch();
      }
    }
    if (!res.ok) {
      if (res.status === 401) {
        return { ok: false, message: "Phiên đăng nhập đã hết hạn." };
      }
      if (res.status === 403) {
        return { ok: false, message: "Bạn không có quyền nghe bản thu này." };
      }
      if (res.status === 404) {
        return { ok: false, message: "Không tìm thấy tệp âm thanh." };
      }
      return {
        ok: false,
        message: "Không tải được bản thu âm. Vui lòng thử lại.",
      };
    }
    const blob = await res.blob();
    if (!blob.size) {
      return { ok: false, message: "Tệp âm thanh trống." };
    }
    return { ok: true, blob };
  } catch {
    if (signal?.aborted) {
      return { ok: false, message: "Đã hủy tải âm thanh." };
    }
    return { ok: false, message: "Mất kết nối khi tải âm thanh." };
  }
}

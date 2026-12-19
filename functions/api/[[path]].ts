interface ProxyContext {
  request: Request;
  env: { BACKEND_URL?: string; PROXY_CLIENT_IP_SECRET?: string };
}

class BodyLimitError extends Error {
  constructor() {
    super("Body exceeds limit");
    this.name = "BodyLimitError";
  }
}

const MiB = 1024 * 1024;
const MEDIA_BYTES_PATH =
  /^\/api\/v1\/admin\/media\/upload-requests\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/bytes$/i;
const MEDIA_COMPLETE_PATH =
  /^\/api\/v1\/admin\/media\/upload-requests\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/complete$/i;
const IMPORT_LONG_ACTION_PATH =
  /^\/api\/v1\/admin\/import\/jobs\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(confirm|review\/(submit|approve|publish))$/i;

/** Chỉ nới đúng các route upload; mọi route khác giữ 2 MiB. */
function maxBodyBytes(method: string, pathname: string): number {
  if (method === "POST" && pathname === "/api/v1/admin/import/jobs")
    return 6 * MiB;
  if (method === "POST" && pathname === "/api/v1/vocabulary/voice-submissions")
    return 3 * MiB;
  if (method === "PUT" && MEDIA_BYTES_PATH.test(pathname)) return 20 * MiB;
  return 2 * MiB;
}

function timeoutMsFor(method: string, pathname: string): number {
  if (
    (method === "POST" && pathname === "/api/v1/admin/import/jobs") ||
    (method === "PUT" && MEDIA_BYTES_PATH.test(pathname)) ||
    (method === "POST" &&
      (MEDIA_COMPLETE_PATH.test(pathname) ||
        IMPORT_LONG_ACTION_PATH.test(pathname)))
  ) {
    return 120_000;
  }
  return 30_000;
}

async function signClientIp(ip: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return Array.from(new Uint8Array(sig), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

function streamWithLimit(
  request: Request,
  limit: number
): ReadableStream<Uint8Array> | ArrayBuffer | null {
  const declared = Number(request.headers.get("Content-Length"));
  if (declared > limit) return null;
  if (!request.body) return new ArrayBuffer(0);
  let length = 0;
  const limiter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      length += chunk.byteLength;
      if (length > limit) {
        controller.error(new BodyLimitError());
        return;
      }
      controller.enqueue(chunk);
    },
  });
  return request.body.pipeThrough(limiter);
}

async function readBody(
  request: Request,
  limit: number
): Promise<ArrayBuffer | null> {
  const declared = Number(request.headers.get("Content-Length"));
  if (declared > limit) return null;
  if (!request.body) return new ArrayBuffer(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body.buffer;
}

function problem(status: number, detail: string): Response {
  return new Response(JSON.stringify({ status, detail }), {
    status,
    headers: {
      "Content-Type": "application/problem+json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    },
  });
}

/** Keep browser requests on the frontend origin, including all auth cookies. */
export async function onRequest({
  request,
  env,
}: ProxyContext): Promise<Response> {
  const incoming = new URL(request.url);
  let upstream: URL;
  try {
    upstream = new URL(env.BACKEND_URL ?? "");
    // Only an explicitly configured HTTPS origin may receive credentials.
    if (
      upstream.protocol !== "https:" ||
      upstream.username ||
      upstream.password ||
      upstream.pathname !== "/" ||
      upstream.search ||
      upstream.hash ||
      upstream.origin === incoming.origin
    )
      throw new Error("Invalid backend origin");
  } catch {
    return problem(503, "Máy chủ chưa được cấu hình kết nối API.");
  }

  if (incoming.pathname !== "/api" && !incoming.pathname.startsWith("/api/")) {
    return problem(404, "Không tìm thấy API.");
  }
  // URL properties preserve the configured host even if a path contains //.
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;
  const headers = new Headers(request.headers);
  for (const key of [...headers.keys()]) {
    if (
      key === "host" ||
      key === "forwarded" ||
      key.startsWith("x-forwarded-") ||
      [
        "connection",
        "content-length",
        "transfer-encoding",
        "if-none-match",
        "if-modified-since",
        "x-proxy-client-ip",
        "x-proxy-client-ip-sig",
      ].includes(key)
    ) {
      headers.delete(key);
    }
  }
  headers.set("Cache-Control", "no-store");
  headers.set("X-Forwarded-Proto", "https");
  const clientIp = request.headers.get("CF-Connecting-IP")?.trim();
  const ipSecret = env.PROXY_CLIENT_IP_SECRET?.trim();
  if (clientIp && ipSecret) {
    headers.set("X-Proxy-Client-Ip", clientIp);
    headers.set(
      "X-Proxy-Client-Ip-Sig",
      await signClientIp(clientIp, ipSecret)
    );
  }
  // Preserve Origin: Spring still checks its exact CORS allowlist and CSRF token.
  const limit = maxBodyBytes(request.method, incoming.pathname);
  try {
    let body: BodyInit | undefined;
    if (!["GET", "HEAD"].includes(request.method)) {
      if (limit > 6 * MiB) {
        const streamed = streamWithLimit(request, limit);
        if (streamed === null)
          return problem(
            413,
            `Dữ liệu gửi lên vượt giới hạn ${limit / MiB} MiB.`
          );
        body = streamed;
      } else {
        const buffered = await readBody(request, limit);
        if (buffered === null)
          return problem(
            413,
            `Dữ liệu gửi lên vượt giới hạn ${limit / MiB} MiB.`
          );
        body = buffered;
      }
    }
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(
        timeoutMsFor(request.method, incoming.pathname)
      ),
    };
    if (body instanceof ReadableStream) {
      init.duplex = "half";
    }
    const response = await fetch(upstream, init);
    const resultHeaders = new Headers(response.headers);
    // Never join Set-Cookie: access, refresh and CSRF cookies must stay separate.
    const cookies =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : (
            response.headers as Headers & { getAll(name: string): string[] }
          ).getAll("Set-Cookie");
    resultHeaders.delete("Set-Cookie");
    for (const cookie of cookies) resultHeaders.append("Set-Cookie", cookie);
    resultHeaders.set("Cache-Control", "no-store");
    resultHeaders.set("X-Content-Type-Options", "nosniff");
    resultHeaders.set("X-Frame-Options", "DENY");
    resultHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
    resultHeaders.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
    resultHeaders.delete("CDN-Cache-Control");
    resultHeaders.delete("Cloudflare-CDN-Cache-Control");
    const location = resultHeaders.get("Location");
    if (location) {
      const redirect = new URL(location, upstream);
      if (
        response.status >= 300 &&
        response.status < 400 &&
        !["GET", "HEAD"].includes(request.method) &&
        (redirect.origin !== upstream.origin ||
          !redirect.pathname.startsWith("/api/"))
      )
        return problem(502, "Máy chủ trả chuyển hướng API không hợp lệ.");
      if (redirect.origin === upstream.origin) {
        resultHeaders.set(
          "Location",
          incoming.origin + redirect.pathname + redirect.search + redirect.hash
        );
      }
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: resultHeaders,
    });
  } catch (error) {
    if (
      error instanceof BodyLimitError ||
      (error instanceof Error && error.cause instanceof BodyLimitError)
    ) {
      return problem(413, `Dữ liệu gửi lên vượt giới hạn ${limit / MiB} MiB.`);
    }
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      return problem(
        504,
        "Máy chủ phản hồi quá thời gian cho phép. Vui lòng thử lại."
      );
    }
    return problem(502, "Không thể kết nối đến máy chủ. Vui lòng thử lại.");
  }
}

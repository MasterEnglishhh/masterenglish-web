import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].ts";

const originalFetch = globalThis.fetch;
const origin = "https://master.example.test";
const env = { BACKEND_URL: "https://api.example.test" };
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("Pages proxy forwards auth body, cookies, CSRF, origin and query without caching", async () => {
  const body = JSON.stringify({
    email: "learner@example.test",
    password: "fixture only",
  });
  globalThis.fetch = async (url, init) => {
    assert.equal(
      String(url),
      "https://api.example.test/api/v1/auth/login?mode=test"
    );
    assert.equal(init?.method, "POST");
    assert.equal(new TextDecoder().decode(init?.body as ArrayBuffer), body);
    assert.equal(init?.redirect, "manual");
    assert.equal(init?.cache, "no-store");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("Origin"), origin);
    assert.equal(headers.get("Cookie"), "XSRF-TOKEN=fixture");
    assert.equal(headers.get("X-XSRF-TOKEN"), "fixture");
    assert.equal(headers.get("X-Forwarded-For"), null);
    assert.equal(headers.get("Forwarded"), null);
    assert.equal(headers.get("Host"), null);
    assert.equal(headers.get("X-Forwarded-Proto"), "https");
    const responseHeaders = new Headers({
      "Content-Type": "application/json",
      "CDN-Cache-Control": "public, max-age=3600",
    });
    responseHeaders.append(
      "Set-Cookie",
      "access_token=one; Path=/; HttpOnly; Secure; SameSite=Lax"
    );
    responseHeaders.append(
      "Set-Cookie",
      "refresh_token=two; Path=/api/v1/auth; Expires=Wed, 01 Jan 2031 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax"
    );
    responseHeaders.append(
      "Set-Cookie",
      "XSRF-TOKEN=three; Path=/; Secure; SameSite=Lax"
    );
    return new Response('{"ok":true}', { headers: responseHeaders });
  };
  const response = await onRequest({
    env,
    request: new Request(origin + "/api/v1/auth/login?mode=test", {
      method: "POST",
      body,
      headers: {
        Origin: origin,
        Cookie: "XSRF-TOKEN=fixture",
        "X-XSRF-TOKEN": "fixture",
        Host: "injected.test",
        Forwarded: "host=evil.test",
        "X-Forwarded-For": "spoofed",
      },
    }),
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("CDN-Cache-Control"), null);
  assert.equal(response.headers.getSetCookie().length, 3);
  assert.match(response.headers.getSetCookie()[1], /Expires=Wed, 01 Jan 2031/);
  assert.deepEqual(await response.json(), { ok: true });
});

test("Pages proxy keeps 401 and quota responses including Retry-After", async () => {
  for (const status of [401, 403, 429]) {
    globalThis.fetch = async (_url, init) => {
      assert.equal(init?.body, undefined);
      return new Response('{"detail":"rejected"}', {
        status,
        headers: { "Retry-After": "60" },
      });
    };
    const response = await onRequest({
      env,
      request: new Request(origin + "/api/v1/users/me"),
    });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("Retry-After"), "60");
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
});

test("Pages proxy fails closed for missing, insecure, path-based or recursive backend URLs", async () => {
  globalThis.fetch = async () => {
    throw new Error("Must not fetch");
  };
  for (const BACKEND_URL of [
    undefined,
    "http://api.example.test",
    "https://user:password@api.example.test",
    "https://api.example.test/api",
    "https://api.example.test/?x=1",
    origin,
  ]) {
    const response = await onRequest({
      env: { BACKEND_URL },
      request: new Request(origin + "/api/v1/auth/csrf"),
    });
    assert.equal(response.status, 503);
  }
});

test("Pages proxy cannot switch its configured host using a crafted path", async () => {
  globalThis.fetch = async (url) => {
    assert.equal(new URL(String(url)).origin, env.BACKEND_URL);
    return new Response("ok");
  };
  assert.equal(
    (
      await onRequest({
        env,
        request: new Request(origin + "/api//evil.test/anything"),
      })
    ).status,
    200
  );
  assert.equal(
    (await onRequest({ env, request: new Request(origin + "/outside") }))
      .status,
    404
  );
});

test("Pages proxy never follows upstream redirects and maps API-origin locations back to the frontend", async () => {
  globalThis.fetch = async (_url, init) => {
    assert.equal(init?.redirect, "manual");
    return new Response(null, {
      status: 307,
      headers: { Location: env.BACKEND_URL + "/api/other?x=1" },
    });
  };
  const response = await onRequest({
    env,
    request: new Request(origin + "/api/old"),
  });
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("Location"), origin + "/api/other?x=1");
});

test("Pages proxy returns a generic failure without leaking upstream details", async () => {
  globalThis.fetch = async () => {
    throw new Error("internal credential detail");
  };
  const response = await onRequest({
    env,
    request: new Request(origin + "/api/v1/auth/csrf"),
  });
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.doesNotMatch(await response.text(), /credential|api\.example/);
});

test("Pages proxy blocks mutation redirects outside the API before a browser can replay the body", async () => {
  for (const location of [
    "https://evil.test/collect",
    "/collect",
    "//evil.test/collect",
  ]) {
    for (const status of [302, 303, 307, 308]) {
      globalThis.fetch = async () =>
        new Response(null, { status, headers: { Location: location } });
      const response = await onRequest({
        env,
        request: new Request(origin + "/api/v1/auth/login", {
          method: "POST",
          body: "private password",
        }),
      });
      assert.equal(response.status, 502, `${status} ${location}`);
      assert.equal(response.headers.get("Location"), null);
      assert.doesNotMatch(await response.text(), /evil\.test|private password/);
    }
  }
});

test("Pages proxy preserves GET pronunciation redirects and internal API mutation redirects", async () => {
  globalThis.fetch = async () =>
    new Response(null, {
      status: 302,
      headers: { Location: "https://media.example.test/audio.mp3" },
    });
  const playback = await onRequest({
    env,
    request: new Request(origin + "/api/v1/vocabulary/pronunciations/id"),
  });
  assert.equal(playback.status, 302);
  assert.equal(
    playback.headers.get("Location"),
    "https://media.example.test/audio.mp3"
  );
  globalThis.fetch = async () =>
    new Response(null, { status: 307, headers: { Location: "/api/new" } });
  const internal = await onRequest({
    env,
    request: new Request(origin + "/api/old", {
      method: "POST",
      body: "private",
    }),
  });
  assert.equal(internal.status, 307);
  assert.equal(internal.headers.get("Location"), origin + "/api/new");
});

test("Pages proxy rejects oversized bodies even with a missing or false content length", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("{}");
  };
  for (const contentLength of [null, "1", String(2 * 1024 * 1024 + 1)]) {
    const headers = contentLength
      ? { "Content-Length": contentLength }
      : undefined;
    const response = await onRequest({
      env,
      request: new Request(origin + "/api/write", {
        method: "POST",
        headers,
        body: new Uint8Array(2 * 1024 * 1024 + 1),
      }),
    });
    assert.equal(response.status, 413);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  assert.equal(calls, 0);
});

const MiB = 1024 * 1024;
const IMPORT_PATH = "/api/v1/admin/import/jobs";
const BYTES_PATH =
  "/api/v1/admin/media/upload-requests/e5000000-0080-4000-8000-000000000001/bytes";

test("Pages proxy forwards admin import uploads up to 6 MiB and rejects one byte more", async () => {
  let forwarded = 0;
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls++;
    forwarded = (init?.body as ArrayBuffer).byteLength;
    return new Response("{}", { status: 201 });
  };
  const exact = await onRequest({
    env,
    request: new Request(origin + IMPORT_PATH, {
      method: "POST",
      body: new Uint8Array(3 * MiB),
    }),
  });
  assert.equal(exact.status, 201);
  assert.equal(forwarded, 3 * MiB);
  const over = await onRequest({
    env,
    request: new Request(origin + IMPORT_PATH, {
      method: "POST",
      body: new Uint8Array(6 * MiB + 1),
    }),
  });
  assert.equal(over.status, 413);
  assert.match((await over.json()).detail, /6 MiB/);
  assert.equal(calls, 1);
});

test("Pages proxy forwards media bytes at exactly 20 MiB via streaming and rejects one byte more", async () => {
  let forwarded = 0;
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls++;
    const body = init?.body;
    if (body instanceof ReadableStream) {
      forwarded = (await new Response(body).arrayBuffer()).byteLength;
    } else {
      forwarded = (body as ArrayBuffer).byteLength;
    }
    return new Response("{}");
  };
  const exact = await onRequest({
    env,
    request: new Request(origin + BYTES_PATH, {
      method: "PUT",
      body: new Uint8Array(20 * MiB),
    }),
  });
  assert.equal(exact.status, 200);
  assert.equal(exact.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(exact.headers.get("X-Frame-Options"), "DENY");
  assert.equal(forwarded, 20 * MiB);
  const over = await onRequest({
    env,
    request: new Request(origin + BYTES_PATH, {
      method: "PUT",
      body: new Uint8Array(20 * MiB + 1),
    }),
  });
  assert.equal(over.status, 413);
  assert.match((await over.json()).detail, /20 MiB/);
  assert.equal(calls, 2);
});

test("Pages proxy returns 504 when upstream times out", async () => {
  globalThis.fetch = async () => {
    const err = new Error("Timed out");
    err.name = "TimeoutError";
    throw err;
  };
  const response = await onRequest({
    env,
    request: new Request(origin + "/api/v1/users/me"),
  });
  assert.equal(response.status, 504);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("X-Frame-Options"), "DENY");
});

test("Pages proxy keeps 2 MiB for every other route, even PUT to the import path or POST to bytes", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("{}");
  };
  for (const [method, path] of [
    ["PUT", IMPORT_PATH],
    ["POST", "/api/v1/admin/media/upload-requests"],
    ["POST", BYTES_PATH],
    ["PUT", BYTES_PATH + "/extra"],
  ] as const) {
    const response = await onRequest({
      env,
      request: new Request(origin + path, {
        method,
        body: new Uint8Array(2 * MiB + 1),
      }),
    });
    assert.equal(response.status, 413, `${method} ${path}`);
    assert.match((await response.json()).detail, /2 MiB/);
  }
  assert.equal(calls, 0);
});

test("Pages proxy gives a lookalike bytes path (.../bytes/extra) only the default 2 MiB", async () => {
  globalThis.fetch = async () => new Response("{}");
  const exact = await onRequest({
    env,
    request: new Request(origin + BYTES_PATH + "/extra", {
      method: "PUT",
      body: new Uint8Array(2 * MiB),
    }),
  });
  assert.equal(exact.status, 200);
  const over = await onRequest({
    env,
    request: new Request(origin + BYTES_PATH + "/extra", {
      method: "PUT",
      body: new Uint8Array(3 * MiB),
    }),
  });
  assert.equal(over.status, 413);
});

test("Pages proxy accepts exactly 2 MiB without altering bytes", async () => {
  const payload = new Uint8Array(2 * 1024 * 1024).fill(42);
  globalThis.fetch = async (_url, init) => {
    const bytes = new Uint8Array(init?.body as ArrayBuffer);
    assert.deepEqual(bytes, payload);
    return new Response("{}");
  };
  assert.equal(
    (
      await onRequest({
        env,
        request: new Request(origin + "/api/write", {
          method: "POST",
          body: payload,
        }),
      })
    ).status,
    200
  );
});

test("Pages proxy signs CF-Connecting-IP when PROXY_CLIENT_IP_SECRET is set and strips spoofed proxy IP headers", async () => {
  const secret = "0123456789abcdef0123456789abcdef";
  let seenIp: string | null = null;
  let seenSig: string | null = null;
  globalThis.fetch = async (_url, init) => {
    const headers = new Headers(init?.headers);
    seenIp = headers.get("X-Proxy-Client-Ip");
    seenSig = headers.get("X-Proxy-Client-Ip-Sig");
    return new Response("{}");
  };
  const res = await onRequest({
    env: { ...env, PROXY_CLIENT_IP_SECRET: secret },
    request: new Request(origin + "/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        "CF-Connecting-IP": "203.0.113.99",
        "X-Proxy-Client-Ip": "1.2.3.4",
        "X-Proxy-Client-Ip-Sig": "forged",
      },
    }),
  });
  assert.equal(res.status, 200);
  assert.equal(seenIp, "203.0.113.99");
  assert.match(seenSig ?? "", /^[0-9a-f]{64}$/);

  let strippedIp: string | null = "untouched";
  let strippedSig: string | null = "untouched";
  globalThis.fetch = async (_url, init) => {
    const headers = new Headers(init?.headers);
    strippedIp = headers.get("X-Proxy-Client-Ip");
    strippedSig = headers.get("X-Proxy-Client-Ip-Sig");
    return new Response("{}");
  };
  await onRequest({
    env,
    request: new Request(origin + "/api/v1/auth/refresh", {
      method: "POST",
      headers: {
        "CF-Connecting-IP": "203.0.113.99",
        "X-Proxy-Client-Ip": "1.2.3.4",
        "X-Proxy-Client-Ip-Sig": "forged",
      },
    }),
  });
  assert.equal(strippedIp, null);
  assert.equal(strippedSig, null);
});

test("Pages proxy forwards admin media complete and import long actions within 2 MiB limit", async () => {
  const id = "e5000000-0080-4000-8000-000000000001";
  const paths = [
    `/api/v1/admin/media/upload-requests/${id}/complete?sync=false`,
    `/api/v1/admin/import/jobs/${id}/confirm`,
    `/api/v1/admin/import/jobs/${id}/review/publish`,
  ];
  globalThis.fetch = async () => new Response("{}");
  for (const path of paths) {
    const ok = await onRequest({
      env,
      request: new Request(origin + path, {
        method: "POST",
        body: new Uint8Array(1024),
      }),
    });
    assert.equal(ok.status, 200, path);
    const over = await onRequest({
      env,
      request: new Request(origin + path, {
        method: "POST",
        body: new Uint8Array(2 * MiB + 1),
      }),
    });
    assert.equal(over.status, 413, path);
  }
});

test("Pages proxy allows up to 3 MiB on vocabulary voice submissions", async () => {
  globalThis.fetch = async () => new Response("{}");
  const path = "/api/v1/vocabulary/voice-submissions";
  const ok = await onRequest({
    env,
    request: new Request(origin + path, {
      method: "POST",
      body: new Uint8Array(2 * MiB + 64 * 1024),
    }),
  });
  assert.equal(ok.status, 200);
  const over = await onRequest({
    env,
    request: new Request(origin + path, {
      method: "POST",
      body: new Uint8Array(3 * MiB + 1),
    }),
  });
  assert.equal(over.status, 413);
});

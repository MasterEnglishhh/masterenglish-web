import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("Pages and standalone apply the same document security policy", async () => {
  assert.ok(
    existsSync("public/_headers"),
    "Pages security headers must be shipped"
  );
  process.env.BACKEND_URL = "http://127.0.0.1:8080";
  const { default: config } = await import("../next.config.ts");
  assert.ok(config.headers);
  const rules = await config.headers();
  const policy = rules.find((rule) => rule.source === "/:path*");
  assert.ok(policy);
  const pages = readFileSync("public/_headers", "utf8");
  for (const [key, value] of Object.entries({
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  })) {
    assert.ok(
      policy.headers.some(
        (header) => header.key === key && header.value === value
      )
    );
    assert.ok(pages.includes(`${key}: ${value}`));
  }
});

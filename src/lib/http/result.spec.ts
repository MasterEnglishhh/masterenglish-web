import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { HttpOutcome } from "./http";
import { toApiResult } from "./result";

describe("toApiResult", () => {
  it("returns ok: true with data when HttpOutcome succeeds", () => {
    const out = toApiResult({ ok: true, status: 200, data: { id: "u1" } });
    assert.deepEqual(out, { ok: true, data: { id: "u1" } });
  });

  it("maps csrf, session, and network outcomes with accurate retryable flags", () => {
    const csrf = toApiResult({
      ok: false,
      reason: "csrf",
      status: 403,
      problem: null,
      retryAfterSeconds: null,
    });
    assert.equal(csrf.ok, false);
    if (!csrf.ok) {
      assert.equal(csrf.error.code, "CSRF_ERROR");
      assert.equal(csrf.error.status, 403);
      assert.equal(csrf.error.retryable, true);
    }

    const session = toApiResult({
      ok: false,
      reason: "session",
      status: 401,
      problem: null,
      retryAfterSeconds: null,
    });
    assert.equal(session.ok, false);
    if (!session.ok) {
      assert.equal(session.error.code, "UNAUTHENTICATED");
      assert.equal(session.error.status, 401);
      assert.equal(session.error.retryable, false);
    }

    const net = toApiResult({
      ok: false,
      reason: "network",
      status: 0,
      problem: null,
      retryAfterSeconds: null,
    });
    assert.equal(net.ok, false);
    if (!net.ok) {
      assert.equal(net.error.code, "NETWORK_ERROR");
      assert.equal(net.error.status, 0);
      assert.equal(net.error.retryable, true);
    }
  });

  it("never leaks 5xx backend details and honors fallback5xxMessage and statusMessages", () => {
    const fiveHundred: HttpOutcome<never> = {
      ok: false,
      reason: "http",
      status: 502,
      problem: { detail: "jdbc:postgresql://internal-secret-host:5432" },
      retryAfterSeconds: null,
    };
    const res = toApiResult(fiveHundred, {
      fallback5xxMessage: "Hệ thống đang bận.",
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.error.message, "Hệ thống đang bận.");
      assert.doesNotMatch(res.error.message, /jdbc|internal-secret/);
      assert.equal(res.error.retryable, true);
      assert.equal(res.error.code, "SERVER_ERROR");
    }

    const custom404 = toApiResult(
      {
        ok: false,
        reason: "http",
        status: 404,
        problem: null,
        retryAfterSeconds: null,
      },
      { statusMessages: { 404: "Không tìm thấy bài học." } }
    );
    assert.equal(custom404.ok, false);
    if (!custom404.ok) {
      assert.equal(custom404.error.message, "Không tìm thấy bài học.");
      assert.equal(custom404.error.retryable, false);
    }
  });

  it("preserves 429 retryAfterSeconds, 4xx Vietnamese detail, and whitelisted fieldLabels", () => {
    const rateLimited = toApiResult({
      ok: false,
      reason: "http",
      status: 429,
      problem: { code: "RATE_LIMITED" },
      retryAfterSeconds: 45,
    });
    assert.equal(rateLimited.ok, false);
    if (!rateLimited.ok) {
      assert.equal(rateLimited.error.code, "RATE_LIMITED");
      assert.equal(rateLimited.error.retryAfterSeconds, 45);
      assert.equal(rateLimited.error.retryable, true);
      assert.match(rateLimited.error.message, /45 giây/);
    }

    const validation = toApiResult(
      {
        ok: false,
        reason: "http",
        status: 422,
        problem: {
          code: "VALIDATION_ERROR",
          detail: "Thông tin chưa hợp lệ.",
          errors: [{ field: "email" }, { field: "secretInternal" }],
        },
        retryAfterSeconds: null,
      },
      { fieldLabels: { email: "Email chưa đúng định dạng." } }
    );
    assert.equal(validation.ok, false);
    if (!validation.ok) {
      assert.equal(validation.error.message, "Thông tin chưa hợp lệ.");
      assert.equal(validation.error.retryable, false);
      assert.deepEqual(validation.error.fieldErrors, {
        email: "Email chưa đúng định dạng.",
      });
    }
  });

  it("marks INVALID_RESPONSE as retryable and hides raw payload issues", () => {
    const invalid = toApiResult({
      ok: false,
      reason: "http",
      status: 200,
      problem: { code: "INVALID_RESPONSE" },
      retryAfterSeconds: null,
    });
    assert.equal(invalid.ok, false);
    if (!invalid.ok) {
      assert.equal(invalid.error.code, "INVALID_RESPONSE");
      assert.equal(invalid.error.retryable, true);
      assert.match(invalid.error.message, /chưa hợp lệ/);
    }
  });
});

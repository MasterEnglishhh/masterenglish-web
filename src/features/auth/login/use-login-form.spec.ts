import assert from "node:assert/strict";
import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { afterEach, describe, it, vi } from "vitest";
import type { ApiResult } from "@/lib/http/result";
import type { AuthUser, LoginCredentials } from "../session/model/auth.model";
import { getRoleHome } from "../session/model/redirect";
import { useLoginForm } from "./use-login-form";

const user: AuthUser = {
  id: "u1",
  email: "an@example.com",
  displayName: "An",
  firstName: "An",
  lastName: "Nguyễn",
  roles: ["LEARNER"],
  phone: null,
  avatarMediaId: null,
};

const submitEvent = {
  preventDefault() {},
} as unknown as FormEvent<HTMLFormElement>;

let replaced: string[] = [];
let accepted: AuthUser[] = [];
let calls: LoginCredentials[] = [];
let loginResult: ApiResult<AuthUser> = { ok: true, data: user };

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: (url: string) => replaced.push(url) }),
}));

vi.mock("../session/use-auth-session", () => ({
  useAuthSession: () => ({
    user: accepted.at(-1) ?? null,
    acceptLogin: (value: AuthUser) => accepted.push(value),
  }),
}));

vi.mock("../session/session.api", () => ({
  login: async (credentials: LoginCredentials) => {
    calls.push(credentials);
    return loginResult;
  },
}));

describe("useLoginForm", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function setup({
    result = { ok: true, data: user },
    redirectTo,
  }: { result?: ApiResult<AuthUser>; redirectTo?: string } = {}) {
    replaced = [];
    accepted = [];
    calls = [];
    loginResult = result;
    const hook = renderHook(() => useLoginForm({ redirectTo }));
    const type = (field: keyof LoginCredentials, value: string) =>
      act(async () => hook.result.current.handleFieldChange(field, value));
    const send = () =>
      act(async () => hook.result.current.onSubmit(submitEvent));
    return { ...hook, type, send };
  }

  it("gửi form trống: báo lỗi từng trường và không gọi máy chủ", async () => {
    const { result, send } = setup();
    await send();
    assert.equal(calls.length, 0);
    assert.equal(result.current.errors.email, "Vui lòng nhập email của bạn.");
    assert.equal(result.current.errors.password, "Vui lòng nhập mật khẩu.");
    assert.equal(result.current.status, "idle");
  });

  it("email sai định dạng được báo riêng, sửa lại thì lỗi của trường đó biến mất", async () => {
    const { result, type, send } = setup();
    await type("email", "khong-hop-le");
    await type("password", "mat-khau");
    await send();
    assert.equal(calls.length, 0);
    assert.match(result.current.errors.email ?? "", /chưa đúng định dạng/);
    assert.equal(result.current.errors.password, undefined);
    await type("email", "an@example.com");
    assert.equal(result.current.errors.email, undefined);
  });

  it("đăng nhập thành công: nhận phiên rồi chuyển tới đích đã yêu cầu", async () => {
    const { result, type, send } = setup({ redirectTo: "/learn/vocabulary" });
    await type("email", "an@example.com");
    await type("password", "mat-khau-dung");
    await send();
    assert.deepEqual(calls, [
      { email: "an@example.com", password: "mat-khau-dung" },
    ]);
    assert.deepEqual(accepted, [user]);
    assert.deepEqual(replaced, ["/learn/vocabulary"]);
    assert.equal(result.current.status, "success");
  });

  it("đăng nhập thành công: xóa mật khẩu khỏi form vì trang đăng nhập còn nằm ẩn trong DOM", async () => {
    const { result, type, send } = setup();
    await type("email", "an@example.com");
    await type("password", "mat-khau-dung");
    await send();
    assert.equal(result.current.values.password, "");
    assert.equal(result.current.values.email, "an@example.com");
  });

  it("không có redirect thì về /learn", async () => {
    const { type, send } = setup();
    await type("email", "an@example.com");
    await type("password", "mat-khau-dung");
    await send();
    assert.deepEqual(replaced, ["/learn"]);
  });

  it("sai thông tin đăng nhập: xóa mật khẩu, giữ email và hiện lỗi từ máy chủ", async () => {
    const error = {
      code: "BAD_CREDENTIALS",
      message: "Email hoặc mật khẩu chưa đúng.",
      status: 401,
      retryable: false,
    };
    const { result, type, send } = setup({ result: { ok: false, error } });
    await type("email", "an@example.com");
    await type("password", "sai-mat-khau");
    await send();
    assert.equal(result.current.values.password, "");
    assert.equal(result.current.values.email, "an@example.com");
    assert.equal(result.current.serverError, error);
    assert.equal(result.current.status, "error");
    assert.equal(accepted.length + replaced.length, 0);
  });

  it("bị giới hạn tần suất: có đếm lùi và lần gửi tiếp theo bị chặn đến khi hết thời gian", async () => {
    const error = {
      code: "RATE_LIMITED",
      message: "Thử lại sau.",
      status: 429,
      retryable: true,
      retryAfterSeconds: 30,
    };
    const { result, type, send } = setup({ result: { ok: false, error } });
    await type("email", "an@example.com");
    await type("password", "mat-khau");
    await send();
    assert.equal(calls.length, 1);
    const seconds = result.current.cooldownSeconds;
    assert.ok(seconds >= 29 && seconds <= 30, `còn ${seconds}s`);
    await send();
    assert.equal(
      calls.length,
      1,
      "không được gọi máy chủ khi còn đang bị chặn"
    );
  });

  it("lỗi do máy chủ chỉ ra theo trường được gắn vào đúng trường", async () => {
    const error = {
      code: "VALIDATION",
      message: "Dữ liệu chưa hợp lệ.",
      status: 400,
      retryable: false,
      fieldErrors: { email: "Email không tồn tại." },
    };
    const { result, type, send } = setup({ result: { ok: false, error } });
    await type("email", "an@example.com");
    await type("password", "mat-khau");
    await send();
    assert.equal(result.current.errors.email, "Email không tồn tại.");
  });

  it("getRoleHome điều hướng đúng khu vực theo từng vai trò quản trị và học viên", () => {
    assert.equal(getRoleHome(["CONTENT_ADMIN"]), "/admin/content");
    assert.equal(getRoleHome(["SYSTEM_ADMIN"]), "/admin/users");
    assert.equal(getRoleHome(["CONTENT_ADMIN", "SYSTEM_ADMIN"]), "/admin");
    assert.equal(getRoleHome(["LEARNER"]), "/learn");
    assert.equal(getRoleHome(["LEARNER", "CONTENT_ADMIN"]), "/admin/content");
  });
});

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  fieldError,
  StatusLine,
  type SaveStatus,
} from "@/components/shared/feedback/save-status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { AuthField } from "../session/components/auth-field";
import {
  deactivateAccount,
  fetchActiveSessions,
  revokeAllSessions,
  type UserSessionInfo,
} from "./account.api";

export function ActiveSessionsCard() {
  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchActiveSessions(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (result.ok) {
        setSessions(result.data);
      } else {
        setStatus({ kind: "error", error: result.error });
      }
    });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, []);

  async function onRevoke(includeCurrent: boolean) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setStatus({ kind: "saving" });
    const result = await revokeAllSessions(includeCurrent, controller.signal);
    request.current = null;
    if (controller.signal.aborted) return;
    if (!result.ok) {
      setStatus({ kind: "error", error: result.error });
      return;
    }
    if (includeCurrent) {
      window.location.replace("/login");
      return;
    }
    setSessions((prev) => prev.filter((item) => item.current));
    setStatus({
      kind: "saved",
      message: "Đã đăng xuất toàn bộ các thiết bị khác.",
    });
  }

  return (
    <section className="glass-card rounded-card-lg grid gap-4 p-6 sm:p-7">
      <h2 className="font-display text-ink m-0 text-xl font-black">
        Phiên đăng nhập đang hoạt động
      </h2>
      <p className="text-text-muted m-0 text-sm font-semibold">
        Kiểm tra các thiết bị đang giữ phiên đăng nhập và thu hồi nếu phát hiện
        bất thường.
      </p>
      {loading ? (
        <p className="text-text-muted m-0 text-sm font-semibold">
          Đang tải danh sách phiên...
        </p>
      ) : sessions.length === 0 ? (
        <p className="text-text-muted m-0 text-sm font-semibold">
          Không có phiên hoạt động nào được ghi nhận.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {sessions.map((session) => (
            <li
              key={session.sessionId}
              className="border-border-subtle grid gap-1 rounded-xl border bg-white/70 p-3 text-sm"
            >
              <div className="text-ink font-bold">
                <strong>
                  {session.current ? "Phiên hiện tại" : "Thiết bị khác"}
                </strong>
                {session.ipAddress ? ` · ${session.ipAddress}` : ""}
              </div>
              {session.userAgent ? (
                <div className="text-text-muted text-xs font-semibold break-words">
                  {session.userAgent}
                </div>
              ) : null}
              <div className="text-text-muted text-xs font-semibold">
                Hoạt động gần nhất:{" "}
                {new Date(session.lastActiveAt).toLocaleString("vi-VN")}
              </div>
            </li>
          ))}
        </ul>
      )}
      <StatusLine status={status} />
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          size="lg"
          disabled={status.kind === "saving" || loading || sessions.length <= 1}
          onClick={() => void onRevoke(false)}
        >
          Đăng xuất thiết bị khác
        </Button>
        <Button
          variant="primary"
          size="lg"
          disabled={
            status.kind === "saving" || loading || sessions.length === 0
          }
          onClick={() => void onRevoke(true)}
        >
          Đăng xuất tất cả thiết bị
        </Button>
      </div>
    </section>
  );
}

export function DeactivateAccountCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (request.current || !confirmed) return;
    const controller = new AbortController();
    request.current = controller;
    setStatus({ kind: "saving" });
    const result = await deactivateAccount(currentPassword, controller.signal);
    request.current = null;
    if (controller.signal.aborted) return;
    if (result.ok) {
      window.location.replace("/login");
      return;
    }
    setStatus({ kind: "error", error: result.error });
  }

  return (
    <form
      className="glass-card rounded-card-lg grid gap-4 p-6 sm:p-7"
      onSubmit={onSubmit}
      noValidate
    >
      <h2 className="font-display text-ink m-0 text-xl font-black">
        Vô hiệu hóa tài khoản
      </h2>
      <p className="text-text-muted m-0 text-sm font-semibold">
        Tài khoản sẽ bị khóa ngay lập tức và mọi phiên đăng nhập trên các thiết
        bị đều bị thu hồi.
      </p>
      <AuthField
        id="account-deactivate-password"
        name="currentPassword"
        label="Xác nhận mật khẩu hiện tại"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        autoComplete="current-password"
        required
        showPasswordToggle
        isPasswordVisible={visible}
        onTogglePassword={() => setVisible((v) => !v)}
        error={fieldError(status, "currentPassword")}
      />
      <label
        htmlFor="account-deactivate-confirm"
        className="text-ink flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold"
      >
        <Checkbox
          id="account-deactivate-confirm"
          checked={confirmed}
          onCheckedChange={(checked) => setConfirmed(Boolean(checked))}
        />
        <span>
          Tôi hiểu tài khoản sẽ bị vô hiệu hóa và không thể tự đăng nhập lại.
        </span>
      </label>
      <StatusLine status={status} />
      <Button
        variant="primary"
        size="lg"
        className="mt-1.5 min-h-[54px] w-full border-0"
        type="submit"
        disabled={status.kind === "saving" || !currentPassword || !confirmed}
        aria-busy={status.kind === "saving"}
      >
        {status.kind === "saving" ? "Đang xử lý..." : "Vô hiệu hóa tài khoản"}
      </Button>
    </form>
  );
}

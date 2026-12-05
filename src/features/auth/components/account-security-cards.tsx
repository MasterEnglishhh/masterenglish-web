"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  fieldError,
  StatusLine,
  type SaveStatus,
} from "@/components/save-status";
import { useAuthSession } from "../hooks/use-auth-session";
import { AuthField } from "./auth-field";
import {
  deactivateAccount,
  fetchActiveSessions,
  revokeAllSessions,
  type UserSessionInfo,
} from "../lib/account-client";

export function ActiveSessionsCard() {
  const { clearSession } = useAuthSession();
  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchActiveSessions(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (result.success) {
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
    if (!result.success) {
      setStatus({ kind: "error", error: result.error });
      return;
    }
    if (includeCurrent) {
      clearSession();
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
    <section className="glass-card account-card auth-form">
      <h2>Phiên đăng nhập đang hoạt động</h2>
      <p className="account-note">
        Kiểm tra các thiết bị đang giữ phiên đăng nhập và thu hồi nếu phát hiện
        bất thường.
      </p>
      {loading ? (
        <p className="account-note">Đang tải danh sách phiên...</p>
      ) : sessions.length === 0 ? (
        <p className="account-note">
          Không có phiên hoạt động nào được ghi nhận.
        </p>
      ) : (
        <ul
          style={{
            display: "grid",
            gap: "0.75rem",
            listStyle: "none",
            padding: 0,
            margin: 0,
          }}
        >
          {sessions.map((session) => (
            <li
              key={session.sessionId}
              style={{
                padding: "0.75rem",
                borderRadius: "0.75rem",
                border: "1px solid var(--border-subtle, rgba(0,0,0,0.1))",
                fontSize: "0.875rem",
              }}
            >
              <div>
                <strong>
                  {session.current ? "Phiên hiện tại" : "Thiết bị khác"}
                </strong>
                {session.ipAddress ? ` · ${session.ipAddress}` : ""}
              </div>
              {session.userAgent ? (
                <div style={{ opacity: 0.75, wordBreak: "break-word" }}>
                  {session.userAgent}
                </div>
              ) : null}
              <div style={{ opacity: 0.7 }}>
                Hoạt động gần nhất:{" "}
                {new Date(session.lastActiveAt).toLocaleString("vi-VN")}
              </div>
            </li>
          ))}
        </ul>
      )}
      <StatusLine status={status} />
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          className="button button-light"
          type="button"
          disabled={status.kind === "saving" || loading || sessions.length <= 1}
          onClick={() => void onRevoke(false)}
        >
          Đăng xuất thiết bị khác
        </button>
        <button
          className="button button-dark"
          type="button"
          disabled={
            status.kind === "saving" || loading || sessions.length === 0
          }
          onClick={() => void onRevoke(true)}
        >
          Đăng xuất tất cả thiết bị
        </button>
      </div>
    </section>
  );
}

export function DeactivateAccountCard() {
  const { clearSession } = useAuthSession();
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
    if (result.success) {
      clearSession();
      window.location.replace("/login");
      return;
    }
    setStatus({
      kind: "error",
      error: result.error,
    });
  }

  return (
    <form
      className="glass-card account-card auth-form"
      onSubmit={onSubmit}
      noValidate
    >
      <h2>Vô hiệu hóa tài khoản</h2>
      <p className="account-note">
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
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          fontSize: "0.875rem",
        }}
      >
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        Tôi hiểu tài khoản sẽ bị vô hiệu hóa và không thể tự đăng nhập lại.
      </label>
      <StatusLine status={status} />
      <button
        className="button button-dark auth-submit"
        type="submit"
        disabled={status.kind === "saving" || !currentPassword || !confirmed}
        aria-busy={status.kind === "saving"}
      >
        {status.kind === "saving" ? "Đang xử lý..." : "Vô hiệu hóa tài khoản"}
      </button>
    </form>
  );
}

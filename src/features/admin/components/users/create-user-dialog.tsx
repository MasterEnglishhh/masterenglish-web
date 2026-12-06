"use client";

import { useState, type FormEvent } from "react";
import { createAdminUser } from "../../lib/admin-client";
import type { UserRole } from "../../types/user-management";
import { AdminDialog } from "../admin-dialog";

const roles: UserRole[] = ["LEARNER", "CONTENT_ADMIN", "SYSTEM_ADMIN"];

export function CreateUserDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (email: string) => void;
}) {
  const [selected, setSelected] = useState<UserRole[]>(["LEARNER"]);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const firstName = String(form.get("firstName") ?? "").trim();
    const lastName = String(form.get("lastName") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const normalized = password.normalize("NFC");
    if (!email || !firstName || !lastName) {
      setError("Hãy nhập email, họ và tên.");
      return;
    }
    if ([...normalized].length < 15 || new TextEncoder().encode(normalized).length > 72) {
      setError("Mật khẩu cần tối thiểu 15 ký tự và tối đa 72 byte UTF-8.");
      return;
    }
    if (!confirmed || !selected.length) {
      setError("Hãy xác nhận email và chọn ít nhất một vai trò.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await createAdminUser({
      email, firstName, lastName, password, roles: selected, emailOwnershipConfirmed: confirmed,
    });
    setPending(false);
    if (!result.success) {
      setError(result.error.message);
      return;
    }
    onCreated(result.data.email);
    onClose();
  }

  return (
    <AdminDialog titleId="create-user-title" onClose={onClose} busy={pending}>
      <form className="admin-modal" onSubmit={submit}>
        <h2 className="admin-modal-title" id="create-user-title">Tạo tài khoản</h2>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <label className="admin-form-field">
          Email
          <input className="admin-search-input" type="email" name="email" autoComplete="off" required maxLength={254} />
        </label>
        <label className="admin-form-field">
          Họ
          <input className="admin-search-input" name="lastName" required maxLength={30} />
        </label>
        <label className="admin-form-field">
          Tên
          <input className="admin-search-input" name="firstName" required maxLength={30} />
        </label>
        <div className="admin-form-field">
          <label htmlFor="admin-initial-password">Mật khẩu ban đầu</label>
          <input id="admin-initial-password" className="admin-search-input" type="password" name="password" autoComplete="new-password"
            aria-describedby="create-user-password-help" required minLength={15} maxLength={256} />
          <small id="create-user-password-help">Tối thiểu 15 ký tự. Chuyển mật khẩu cho người dùng qua kênh riêng.</small>
        </div>
        <fieldset className="admin-source-field">
          <legend>Vai trò</legend>
          {roles.map((role) => (
            <label key={role}>
              <input type="checkbox" checked={selected.includes(role)} disabled={pending}
                onChange={(event) => setSelected(event.target.checked ? [...selected, role] : selected.filter((value) => value !== role))} />
              {" "}{role}
            </label>
          ))}
        </fieldset>
        <label>
          <input type="checkbox" checked={confirmed} required disabled={pending}
            onChange={(event) => setConfirmed(event.target.checked)} />
          {" "}Tôi đã xác minh email thuộc về người nhận. Tài khoản sẽ hoạt động ngay.
        </label>
        <div className="admin-form-actions">
          <button className="btn-3d-outline btn-sm" type="button" onClick={onClose} disabled={pending}>Hủy</button>
          <button className="btn-3d-lime btn-sm" type="submit" disabled={pending || !confirmed || !selected.length}>
            {pending ? "Đang tạo…" : "Tạo tài khoản"}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

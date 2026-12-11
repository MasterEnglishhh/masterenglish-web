"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { isUuid } from "@/lib/http/api-validation";
import {
  fetchAdminUser,
  lockAdminUser,
  revokeAdminUserSessions,
  unlockAdminUser,
  updateAdminUserRoles,
  type AdminResult,
} from "../lib/admin-client";
import type { AdminUser, UserRole } from "../types/user-management";
import { RequireSystemAdmin } from "../shell/require-admin";
import { RevokeSessionsDialog } from "./users/revoke-sessions-dialog";
import { UserLockModal } from "./users/user-lock-modal";
import { UserRoleModal } from "./users/user-role-modal";

export function AdminUserDetail() {
  return (
    <RequireSystemAdmin>
      <UserDetailRoute />
    </RequireSystemAdmin>
  );
}

function UserDetailRoute() {
  const id = useSearchParams().get("id");
  if (!id || !isUuid(id))
    return (
      <EmptyState
        className="admin-empty"
        title="Chưa chọn người dùng"
        action={
          <Link href="/admin/users" className="btn-primary btn-sm">
            Về danh sách
          </Link>
        }
      >
        Mở trang này từ danh sách người dùng.
      </EmptyState>
    );
  return <UserDetailContent key={id} id={id} />;
}

const dateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString("vi-VN") : "Chưa có";

/** Khóa không thời hạn được backend lưu thành mốc cuối năm 2099. */
const lockExpiry = (value?: string | null) =>
  !value || new Date(value).getUTCFullYear() >= 2099
    ? "Không thời hạn"
    : dateTime(value);

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Hoạt động",
  LOCKED: "Đã khóa",
  DISABLED: "Vô hiệu",
  PENDING_VERIFICATION: "Chờ OTP",
};

export function UserDetailContent({ id }: { id: string }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [modal, setModal] = useState<"roles" | "lock" | "revoke" | null>(null);

  const load = useCallback(async () => {
    const result = await fetchAdminUser(id);
    if (result.success) {
      setUser(result.data);
      setLoadError(null);
    } else setLoadError(result.error.message);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải chi tiết khi mở trang
    void load();
  }, [load]);

  /** Đọc lại từ máy chủ sau mỗi thay đổi: phản hồi mutation không kèm lý do khóa. */
  async function change(
    call: () => Promise<AdminResult<unknown>>,
    report = setMutationError
  ) {
    setMutationError(null);
    setRevokeError(null);
    const result = await call();
    if (!result.success) {
      report(result.error.message);
      return false;
    }
    await load();
    return true;
  }

  return (
    <div>
      <div className="admin-heading">
        <Link href="/admin/users" className="btn-ghost btn-sm admin-back-link">
          ← Danh sách người dùng
        </Link>
        <h1 className="admin-title">{user?.displayName ?? "Người dùng"}</h1>
        {user && <p className="admin-description">{user.email}</p>}
      </div>

      {loadError && (
        <ErrorState variant="inline" message={loadError} onRetry={load} />
      )}
      {revokeError && (
        <ErrorState variant="inline" message={`Hủy phiên thất bại. ${revokeError}`} />
      )}
      {!user && !loadError && <p role="status">Đang tải tài khoản...</p>}

      {user && (
        <section className="glass-card admin-card">
          <dl className="admin-facts">
            <div>
              <dt>Trạng thái</dt>
              <dd>{STATUS_LABELS[user.status] ?? user.status}</dd>
            </div>
            <div>
              <dt>Vai trò</dt>
              <dd>{user.roles.join(", ")}</dd>
            </div>
            <div>
              <dt>Số điện thoại</dt>
              <dd>{user.phone || "Chưa có"}</dd>
            </div>
            <div>
              <dt>Ngày đăng ký</dt>
              <dd>{dateTime(user.createdAt)}</dd>
            </div>
            <div>
              <dt>Đăng nhập cuối</dt>
              <dd>{dateTime(user.lastLoginAt)}</dd>
            </div>
            <div>
              <dt>Phiên đang hoạt động</dt>
              <dd>{user.activeSessionsCount}</dd>
            </div>
            {user.status === "LOCKED" && (
              <>
                <div>
                  <dt>Lý do khóa</dt>
                  <dd>{user.lockReason || "Không có trong nhật ký"}</dd>
                </div>
                <div>
                  <dt>Khóa đến</dt>
                  <dd>{lockExpiry(user.lockedUntil)}</dd>
                </div>
              </>
            )}
          </dl>
          <div className="admin-tabs">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setModal("roles")}
            >
              Đổi vai trò
            </button>
            {user.activeSessionsCount > 0 && (
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setModal("revoke")}
              >
                Hủy phiên
              </button>
            )}
            <button
              type="button"
              className={
                user.status === "LOCKED"
                  ? "btn-lime btn-sm"
                  : "btn-danger-soft btn-sm"
              }
              onClick={() => setModal("lock")}
            >
              {user.status === "LOCKED" ? "Mở khóa" : "Khóa tài khoản"}
            </button>
            <Link
              className="btn-ghost btn-sm"
              href={`/admin/notifications?userId=${user.id}`}
            >
              Xem thông báo
            </Link>
          </div>
        </section>
      )}

      {user && modal === "roles" && (
        <UserRoleModal
          user={user}
          onClose={() => setModal(null)}
          onSave={(userId, roles: UserRole[]) =>
            change(() => updateAdminUserRoles(userId, roles))
          }
          mutationError={mutationError}
        />
      )}
      {user && modal === "lock" && (
        <UserLockModal
          user={user}
          onClose={() => setModal(null)}
          onConfirm={(target, reason) =>
            change(() =>
              target.status === "LOCKED"
                ? unlockAdminUser(target.id)
                : lockAdminUser(target.id, (reason ?? "").trim())
            )
          }
          mutationError={mutationError}
        />
      )}
      {user && modal === "revoke" && (
        <RevokeSessionsDialog
          user={user}
          onClose={() => setModal(null)}
          onConfirm={(userId) =>
            void change(() => revokeAdminUserSessions(userId), setRevokeError)
          }
        />
      )}
    </div>
  );
}

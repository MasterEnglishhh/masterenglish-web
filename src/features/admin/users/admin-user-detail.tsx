"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { isUuid } from "@/lib/http/api-validation";
import type { ApiResult } from "@/lib/http/result";
import { RequireSystemAdmin } from "../shell/require-admin";
import { RevokeSessionsDialog } from "./dialogs/revoke-sessions-dialog";
import { UserLockModal } from "./dialogs/user-lock-modal";
import { UserRoleModal } from "./dialogs/user-role-modal";
import {
  fetchAdminUser,
  lockAdminUser,
  revokeAdminUserSessions,
  unlockAdminUser,
  updateAdminUserRoles,
} from "./users.api";
import {
  formatLockExpiry,
  formatUserDateTime,
  USER_DETAIL_STATUS_LABELS,
  type AdminUser,
  type UserRole,
} from "./users.model";

export function AdminUserDetail() {
  return (
    <RequireSystemAdmin>
      <UserDetailRoute />
    </RequireSystemAdmin>
  );
}

function UserDetailRoute() {
  const id = useSearchParams().get("id");
  if (!id || !isUuid(id)) {
    return (
      <EmptyState
        className="mt-6"
        title="Chưa chọn người dùng"
        action={
          <Link
            href="/admin/users"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Về danh sách
          </Link>
        }
      >
        Mở trang này từ danh sách người dùng.
      </EmptyState>
    );
  }
  return <UserDetailContent key={id} id={id} />;
}

export function UserDetailContent({ id }: { id: string }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [modal, setModal] = useState<"roles" | "lock" | "revoke" | null>(null);

  const load = useCallback(async () => {
    const result = await fetchAdminUser(id);
    if (result.ok) {
      setUser(result.data);
      setLoadError(null);
    } else {
      setLoadError(result.error.message);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải chi tiết khi mở trang
    void load();
  }, [load]);

  /** Đọc lại từ máy chủ sau mỗi thay đổi: phản hồi mutation không kèm lý do khóa. */
  async function change(
    call: () => Promise<ApiResult<unknown>>,
    report = setMutationError
  ) {
    setMutationError(null);
    setRevokeError(null);
    const result = await call();
    if (!result.ok) {
      report(result.error.message);
      return false;
    }
    await load();
    return true;
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/users"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "mb-3",
          })}
        >
          ← Danh sách người dùng
        </Link>
        <h1 className="font-display text-ink text-3xl font-extrabold tracking-tight">
          {user?.displayName ?? "Người dùng"}
        </h1>
        {user && <p className="text-text-muted mt-1 text-sm">{user.email}</p>}
      </div>

      {loadError && (
        <ErrorState variant="inline" message={loadError} onRetry={load} />
      )}
      {revokeError && (
        <ErrorState
          variant="inline"
          message={`Hủy phiên thất bại. ${revokeError}`}
        />
      )}
      {!user && !loadError && <p role="status">Đang tải tài khoản...</p>}

      {user && (
        <section className="glass-card rounded-card-lg p-6">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Trạng thái
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {USER_DETAIL_STATUS_LABELS[user.status] ?? user.status}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Vai trò
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {user.roles.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Số điện thoại
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {user.phone || "Chưa có"}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Ngày đăng ký
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {formatUserDateTime(user.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Đăng nhập cuối
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {formatUserDateTime(user.lastLoginAt)}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                Phiên đang hoạt động
              </dt>
              <dd className="text-ink mt-1 font-semibold">
                {user.activeSessionsCount}
              </dd>
            </div>
            {user.status === "LOCKED" && (
              <>
                <div>
                  <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                    Lý do khóa
                  </dt>
                  <dd className="text-danger-ink mt-1 font-semibold">
                    {user.lockReason || "Không có trong nhật ký"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted text-xs font-extrabold tracking-wider uppercase">
                    Khóa đến
                  </dt>
                  <dd className="text-ink mt-1 font-semibold">
                    {formatLockExpiry(user.lockedUntil)}
                  </dd>
                </div>
              </>
            )}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => setModal("roles")}>
              Đổi vai trò
            </Button>
            {user.activeSessionsCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setModal("revoke")}
              >
                Hủy phiên
              </Button>
            )}
            <Button
              variant={user.status === "LOCKED" ? "lime" : "danger"}
              size="sm"
              onClick={() => setModal("lock")}
            >
              {user.status === "LOCKED" ? "Mở khóa" : "Khóa tài khoản"}
            </Button>
            <Link
              className={buttonVariants({ variant: "ghost", size: "sm" })}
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

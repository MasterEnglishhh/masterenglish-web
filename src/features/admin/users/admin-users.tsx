"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { RequireSystemAdmin } from "../shell/require-admin";
import { useAdminUsers } from "./hooks/use-admin-users";
import { UserTable } from "./user-table";

export function AdminUsers() {
  return (
    <RequireSystemAdmin>
      <AdminUsersContent />
    </RequireSystemAdmin>
  );
}

function AdminUsersContent() {
  const {
    users,
    totalCount,
    totalPages,
    isLoading,
    error,
    mutationError,
    revokeError,
    notice,
    filters,
    setFilters,
    toggleLockUser,
    updateUserRoles,
    revokeUserSessions,
    refreshUsers,
  } = useAdminUsers();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            QUẢN TRỊ TÀI KHOẢN & PHÂN QUYỀN
          </span>
          <h1 className="font-display text-ink mt-1 text-3xl font-extrabold tracking-tight">
            Quản lý Người dùng &{" "}
            <em className="text-indigo italic">Phân quyền</em>
          </h1>
          <p className="text-text-muted mt-1.5 max-w-2xl text-sm">
            Tra cứu tài khoản, gán/thu hồi vai trò quản trị (SYSTEM_ADMIN,
            CONTENT_ADMIN), kiểm soát trạng thái khóa và quản lý các phiên đăng
            nhập đang hoạt động.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/system"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Chính sách & Nhật ký
          </Link>
          <Link
            href="/admin/notifications"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Thông báo & Nhắc học
          </Link>
        </div>
      </div>

      {error && (
        <ErrorState variant="inline" message={error} onRetry={refreshUsers} />
      )}
      {revokeError && <ErrorState variant="inline" message={revokeError} />}
      {notice && (
        <div
          role="status"
          className="rounded-card-md border-mint bg-mint/60 text-success-ink mb-4 border px-4 py-3 text-sm font-semibold"
        >
          {notice}
        </div>
      )}

      <UserTable
        users={users}
        totalCount={totalCount}
        totalPages={totalPages}
        isLoading={isLoading}
        hasLoadError={Boolean(error)}
        mutationError={mutationError}
        filters={filters}
        onFilterChange={setFilters}
        onToggleLock={toggleLockUser}
        onUpdateRoles={updateUserRoles}
        onRevokeSessions={revokeUserSessions}
      />
    </div>
  );
}

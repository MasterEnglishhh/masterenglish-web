"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Key, LogOut, ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-display/data-table";
import { Pagination } from "@/components/ui/data-display/pagination";
import { AdminFilterBar } from "../shared/admin-filter-bar";
import { RevokeSessionsDialog } from "./dialogs/revoke-sessions-dialog";
import { UserLockModal } from "./dialogs/user-lock-modal";
import { UserRoleModal } from "./dialogs/user-role-modal";
import {
  formatUserDateTime,
  ROLE_BADGE_VARIANT,
  USER_TABLE_STATUS_META,
  type AdminUser,
  type UserFilterState,
  type UserRole,
  type UserStatus,
} from "./users.model";

interface UserTableProps {
  users: AdminUser[];
  totalCount: number;
  totalPages?: number;
  isLoading?: boolean;
  hasLoadError?: boolean;
  mutationError?: string | null;
  filters: UserFilterState;
  onFilterChange: (filters: UserFilterState) => void;
  onToggleLock: (user: AdminUser, reason?: string) => Promise<boolean>;
  onUpdateRoles: (userId: string, roles: UserRole[]) => Promise<boolean>;
  onRevokeSessions: (userId: string) => void;
}

const selectClass =
  "h-11 w-full min-w-0 max-w-full rounded-pill border border-border-subtle bg-white px-4 text-sm font-semibold text-ink focus:border-indigo focus:outline-none sm:w-auto";

function StatusBadge({ status }: { status: UserStatus }) {
  const meta = USER_TABLE_STATUS_META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function UserTable({
  users,
  totalCount,
  totalPages = 1,
  isLoading = false,
  hasLoadError = false,
  mutationError,
  filters,
  onFilterChange,
  onToggleLock,
  onUpdateRoles,
  onRevokeSessions,
}: UserTableProps) {
  const [roleModalUser, setRoleModalUser] = useState<AdminUser | null>(null);
  const [lockModalUser, setLockModalUser] = useState<AdminUser | null>(null);
  const [revokeUser, setRevokeUser] = useState<AdminUser | null>(null);
  const actionsDisabled = isLoading || hasLoadError;

  const columns = useMemo<ColumnDef<AdminUser, unknown>[]>(
    () => [
      {
        id: "user",
        header: "Người dùng",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div>
              <Link
                className="text-ink hover:text-indigo font-bold no-underline hover:underline"
                href={`/admin/users/detail?id=${u.id}`}
              >
                {u.displayName}
              </Link>
              <div className="text-text-muted text-xs">{u.email}</div>
              <Link
                className="text-indigo-deep text-xs font-semibold no-underline hover:underline"
                href={`/admin/notifications?userId=${u.id}`}
              >
                Xem thông báo
              </Link>
            </div>
          );
        },
      },
      {
        id: "roles",
        header: "Vai trò",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1.5">
            {row.original.roles.map((role) => (
              <Badge key={role} variant={ROLE_BADGE_VARIANT[role] ?? "neutral"}>
                {role}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "status",
        header: "Trạng thái",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "sessions",
        header: "Phiên hoạt động",
        cell: ({ row }) => (
          <span>
            <strong>{row.original.activeSessionsCount}</strong> phiên
          </span>
        ),
      },
      {
        id: "lastLoginAt",
        header: "Đăng nhập cuối",
        cell: ({ row }) => (
          <span className="text-text-muted text-xs">
            {formatUserDateTime(row.original.lastLoginAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Thao tác",
        meta: { headerClassName: "text-right", cellClassName: "text-right" },
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                title="Phân vai trò"
                disabled={actionsDisabled}
                onClick={() => setRoleModalUser(u)}
              >
                <Key size={13} aria-hidden="true" /> Vai trò
              </Button>
              {u.activeSessionsCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  title="Thu hồi phiên (Revoke Session)"
                  disabled={actionsDisabled}
                  onClick={() => setRevokeUser(u)}
                >
                  <LogOut size={13} aria-hidden="true" /> Hủy phiên
                </Button>
              )}
              <Button
                variant={u.status === "LOCKED" ? "lime" : "danger"}
                size="sm"
                title={
                  u.status === "LOCKED" ? "Mở khóa tài khoản" : "Khóa tài khoản"
                }
                disabled={actionsDisabled}
                onClick={() => setLockModalUser(u)}
              >
                <ShieldAlert size={13} aria-hidden="true" />{" "}
                {u.status === "LOCKED" ? "Mở khóa" : "Khóa"}
              </Button>
            </div>
          );
        },
      },
    ],
    [actionsDisabled]
  );

  return (
    <div>
      <AdminFilterBar
        search={filters.search}
        onSearchChange={(search) => onFilterChange({ ...filters, search })}
        searchLabel="Tìm người dùng theo tên hoặc email"
        placeholder="Tìm theo tên hoặc email..."
      >
        <select
          className={selectClass}
          aria-label="Lọc theo vai trò"
          value={filters.role}
          onChange={(e) =>
            onFilterChange({
              ...filters,
              role: e.target.value as UserRole | "ALL",
            })
          }
        >
          <option value="ALL">Tất cả vai trò</option>
          <option value="SYSTEM_ADMIN">SYSTEM_ADMIN</option>
          <option value="CONTENT_ADMIN">CONTENT_ADMIN</option>
          <option value="LEARNER">LEARNER</option>
        </select>
        <select
          className={selectClass}
          aria-label="Lọc theo trạng thái"
          value={filters.status}
          onChange={(e) =>
            onFilterChange({
              ...filters,
              status: e.target.value as UserStatus | "ALL",
            })
          }
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Hoạt động (Active)</option>
          <option value="LOCKED">Đã khóa (Locked)</option>
          <option value="PENDING_VERIFICATION">Chờ OTP</option>
        </select>
        <select
          className={selectClass}
          aria-label="Sắp xếp danh sách"
          value={filters.sort ?? ""}
          onChange={(e) =>
            onFilterChange({
              ...filters,
              sort: (e.target.value || undefined) as UserFilterState["sort"],
            })
          }
        >
          <option value="">Thứ tự mặc định</option>
          <option value="createdAt,desc">Mới đăng ký trước</option>
          <option value="createdAt,asc">Đăng ký lâu nhất trước</option>
          <option value="email,asc">Email A → Z</option>
          <option value="email,desc">Email Z → A</option>
        </select>
      </AdminFilterBar>

      {isLoading && (
        <p className="text-text-muted mt-3 text-sm" role="status">
          Đang tải danh sách tài khoản...
        </p>
      )}
      {!isLoading && !hasLoadError && users.length === 0 && (
        <EmptyState
          className="mt-4"
          title="Không tìm thấy người dùng phù hợp"
        />
      )}
      {users.length > 0 && (
        <DataTable
          label="Bảng người dùng"
          data={users}
          columns={columns}
          getRowId={(u) => u.id}
          footer={
            <Pagination
              className="border-ink/6 border-t px-5 py-3.5"
              label="Phân trang người dùng"
              page={filters.page}
              totalPages={totalPages}
              busy={actionsDisabled}
              onChange={(page) => onFilterChange({ ...filters, page })}
              summary={
                <>
                  Hiển thị <strong>{users.length}</strong> /{" "}
                  <strong>{totalCount}</strong> tài khoản
                </>
              }
            />
          }
        />
      )}

      {roleModalUser && (
        <UserRoleModal
          key={roleModalUser.id}
          user={roleModalUser}
          onClose={() => setRoleModalUser(null)}
          onSave={onUpdateRoles}
          mutationError={mutationError}
        />
      )}
      {revokeUser && (
        <RevokeSessionsDialog
          user={revokeUser}
          onClose={() => setRevokeUser(null)}
          onConfirm={onRevokeSessions}
        />
      )}
      {lockModalUser && (
        <UserLockModal
          user={lockModalUser}
          onClose={() => setLockModalUser(null)}
          onConfirm={onToggleLock}
          mutationError={mutationError}
        />
      )}
    </div>
  );
}

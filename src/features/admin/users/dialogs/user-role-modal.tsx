"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { cn } from "@/lib/cn";
import { createLatestRequestTracker } from "@/lib/http/latest-request";
import { useUserModalSave } from "./use-user-modal-save";
import { fetchAdminUser } from "../users.api";
import type { AdminUser, UserRole } from "../users.model";

interface UserRoleModalProps {
  user: AdminUser;
  onClose: () => void;
  onSave: (userId: string, roles: UserRole[]) => Promise<boolean>;
  mutationError?: string | null;
}

const ROLES: { role: UserRole; hint: string }[] = [
  {
    role: "LEARNER",
    hint: "Người học tiếng Anh và luyện đề TOEIC thông thường",
  },
  {
    role: "CONTENT_ADMIN",
    hint: "Biên soạn, kiểm duyệt và xuất bản từ vựng, ngữ pháp, đề thi",
  },
  {
    role: "SYSTEM_ADMIN",
    hint: "Toàn quyền quản trị tài khoản, cấu hình hệ thống và audit log",
  },
];

export function UserRoleModal({
  user,
  onClose,
  onSave,
  mutationError,
}: UserRoleModalProps) {
  const [selectedRoles, setSelectedRoles] = useState<UserRole[] | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const requests = useRef(createLatestRequestTracker());
  const { busy, failed, save } = useUserModalSave(onClose);

  const loadDetail = useCallback(async () => {
    const tracker = requests.current;
    const ticket = tracker.begin();
    setDetailError(null);
    setSelectedRoles(null);
    try {
      const result = await fetchAdminUser(user.id);
      if (!tracker.isCurrent(ticket)) return;
      if (result.ok) setSelectedRoles(result.data.roles);
      else setDetailError(result.error.message);
    } catch {
      if (tracker.isCurrent(ticket)) {
        setDetailError("Không thể tải chi tiết tài khoản.");
      }
    }
  }, [user.id]);

  useEffect(() => {
    const tracker = requests.current;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải chi tiết khi mở hộp thoại
    void loadDetail();
    return () => tracker.invalidate();
  }, [loadDetail]);

  const toggleRole = (role: UserRole) => {
    if (!selectedRoles || busy) return;
    if (selectedRoles.includes(role)) {
      if (selectedRoles.length === 1) return; // không để người dùng không còn vai trò nào
      setSelectedRoles(selectedRoles.filter((r) => r !== role));
    } else {
      setSelectedRoles([...selectedRoles, role]);
    }
  };

  return (
    <Dialog
      kicker="PHÂN QUYỀN HỆ THỐNG"
      title={`Cập nhật vai trò cho ${user.displayName}`}
      description={
        <p className="text-text-muted text-sm">
          Email: <strong>{user.email}</strong>
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      {detailError && (
        <ErrorState
          variant="inline"
          message={detailError}
          onRetry={loadDetail}
        />
      )}
      {!selectedRoles && !detailError && (
        <p className="text-text-muted text-sm" role="status">
          Đang tải vai trò của tài khoản...
        </p>
      )}
      {failed && (
        <ErrorState
          variant="inline"
          message={mutationError || "Không thể lưu vai trò. Vui lòng thử lại."}
        />
      )}
      {selectedRoles && (
        <div className="mt-3 grid gap-2.5">
          {ROLES.map(({ role, hint }) => {
            const isChecked = selectedRoles.includes(role);
            return (
              <label
                key={role}
                className={cn(
                  "rounded-card-sm flex cursor-pointer items-start gap-3 border p-3.5 transition-colors",
                  isChecked
                    ? "border-indigo bg-lavender-wash"
                    : "border-border-subtle hover:border-indigo/40 bg-white"
                )}
              >
                <input
                  type="checkbox"
                  className="accent-indigo mt-1 h-4 w-4"
                  checked={isChecked}
                  disabled={busy}
                  onChange={() => toggleRole(role)}
                />
                <span className="grid gap-0.5">
                  <strong className="text-ink text-sm">{role}</strong>
                  <small className="text-text-muted text-xs">{hint}</small>
                </span>
              </label>
            );
          })}
        </div>
      )}
      <p className="text-text-muted mt-3 text-xs">
        Lưu vai trò sẽ hủy mọi phiên đăng nhập của tài khoản này; người dùng
        phải đăng nhập lại.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
          Hủy bỏ
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={busy || !selectedRoles?.length}
          onClick={() =>
            selectedRoles?.length && save(() => onSave(user.id, selectedRoles))
          }
        >
          {busy ? "Đang lưu..." : "Lưu thay đổi vai trò"}
        </Button>
      </div>
    </Dialog>
  );
}

"use client";

import { useId, useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { useUserModalSave } from "./use-user-modal-save";
import type { AdminUser } from "../users.model";

interface UserLockModalProps {
  user: AdminUser;
  onClose: () => void;
  onConfirm: (user: AdminUser, reason?: string) => Promise<boolean>;
  mutationError?: string | null;
}

export function UserLockModal({
  user,
  onClose,
  onConfirm,
  mutationError,
}: UserLockModalProps) {
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const isLocking = user.status !== "LOCKED";
  const { busy, failed, save } = useUserModalSave(onClose);

  return (
    <Dialog
      kicker="TRẠNG THÁI TÀI KHOẢN"
      title={isLocking ? "Khóa tài khoản người dùng" : "Mở khóa tài khoản"}
      description={
        <p className="text-text-muted text-sm">
          Tài khoản: <strong>{user.email}</strong> ({user.displayName})
        </p>
      }
      busy={busy}
      onClose={onClose}
    >
      {failed && (
        <ErrorState
          variant="inline"
          message={
            mutationError ||
            "Không thể đổi trạng thái tài khoản. Vui lòng thử lại."
          }
        />
      )}
      {isLocking ? (
        <div className="mt-3">
          <label
            htmlFor={reasonId}
            className="text-ink mb-1.5 block text-sm font-bold"
          >
            Lý do khóa tài khoản (bắt buộc, được ghi vào nhật ký):
          </label>
          <textarea
            id={reasonId}
            className="rounded-card-sm border-border-subtle text-ink focus:border-indigo w-full border bg-white p-3 text-sm focus:outline-none disabled:opacity-60"
            value={reason}
            disabled={busy}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Nhập lý do khóa..."
          />
          <p className="text-danger-ink mt-2 text-xs font-semibold">
            Lưu ý: khóa tài khoản sẽ đồng thời thu hồi mọi phiên đăng nhập
            (Active Sessions) ngay lập tức.
          </p>
        </div>
      ) : (
        <p className="text-text-muted mt-3 text-sm">
          Bạn có chắc chắn muốn mở khóa cho tài khoản này? Người dùng sẽ có thể
          đăng nhập bình thường.
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
          Hủy bỏ
        </Button>
        <Button
          variant={isLocking ? "danger" : "lime"}
          size="sm"
          disabled={busy || (isLocking && !reason.trim())}
          onClick={() => save(() => onConfirm(user, reason))}
        >
          {busy
            ? "Đang lưu..."
            : isLocking
              ? "Xác nhận khóa"
              : "Xác nhận mở khóa"}
        </Button>
      </div>
    </Dialog>
  );
}

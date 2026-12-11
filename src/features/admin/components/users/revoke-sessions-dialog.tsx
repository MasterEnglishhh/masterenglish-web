import { Dialog } from "@/components/ui/dialog";
import type { AdminUser } from "../../types/user-management";

export function RevokeSessionsDialog({
  user,
  onClose,
  onConfirm,
}: {
  user: AdminUser;
  onClose: () => void;
  onConfirm: (userId: string) => void;
}) {
  return (
    <Dialog
      kicker="PHIÊN ĐĂNG NHẬP"
      title="Hủy mọi phiên đăng nhập?"
      description={
        <p className="admin-modal-note">
          <strong>{user.email}</strong> đang có {user.activeSessionsCount} phiên
          và sẽ phải đăng nhập lại trên mọi thiết bị. Nếu đây là tài khoản của
          bạn, bạn cũng bị đăng xuất.
        </p>
      }
      onClose={onClose}
    >
      <div className="admin-form-actions">
        <button type="button" className="btn-ghost btn-sm" onClick={onClose}>
          Hủy bỏ
        </button>
        <button
          type="button"
          className="btn-danger-soft btn-sm"
          onClick={() => {
            onConfirm(user.id);
            onClose();
          }}
        >
          Xác nhận hủy phiên
        </button>
      </div>
    </Dialog>
  );
}

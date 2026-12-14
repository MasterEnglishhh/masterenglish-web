import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import type { AdminUser } from "../users.model";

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
        <p className="text-text-muted text-sm">
          <strong>{user.email}</strong> đang có {user.activeSessionsCount} phiên
          và sẽ phải đăng nhập lại trên mọi thiết bị. Nếu đây là tài khoản của
          bạn, bạn cũng bị đăng xuất.
        </p>
      }
      onClose={onClose}
    >
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose}>
          Hủy bỏ
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            onConfirm(user.id);
            onClose();
          }}
        >
          Xác nhận hủy phiên
        </Button>
      </div>
    </Dialog>
  );
}

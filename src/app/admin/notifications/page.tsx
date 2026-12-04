import { Suspense } from "react";
import { AdminNotifications } from "@/features/notifications";

export default function AdminNotificationsPage() {
  // useSearchParams cần Suspense với static export.
  return (
    <Suspense fallback={<p role="status">Đang tải thông báo...</p>}>
      <AdminNotifications />
    </Suspense>
  );
}

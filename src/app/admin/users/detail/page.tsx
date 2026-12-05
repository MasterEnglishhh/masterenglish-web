import { Suspense } from "react";
import { AdminUserDetail } from "@/features/admin";

export default function AdminUserDetailPage() {
  // useSearchParams cần Suspense với static export.
  return (
    <Suspense fallback={<p role="status">Đang tải tài khoản...</p>}>
      <AdminUserDetail />
    </Suspense>
  );
}

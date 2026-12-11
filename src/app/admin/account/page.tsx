import type { Metadata } from "next";
import { AccountSettings } from "@/features/auth";

export const metadata: Metadata = { title: "Tài khoản quản trị" };
export default function AdminAccountPage() {
  return (
    <>
      <div className="mb-7">
        <h1 className="m-0 mb-2.5 font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-black leading-[1.15] text-ink">
          Tài khoản của tôi
        </h1>
        <p className="m-0 max-w-[62ch] font-semibold text-text-muted">
          Cập nhật thông tin cá nhân và đổi mật khẩu.
        </p>
      </div>
      <AccountSettings />
    </>
  );
}

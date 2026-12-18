import type { Metadata } from "next";
import { AccountSettings } from "@/features/auth";

export const metadata: Metadata = { title: "Tài khoản quản trị" };
export default function AdminAccountPage() {
  return (
    <>
      <div className="mb-7">
        <h1 className="font-display text-ink m-0 mb-2.5 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.15] font-black">
          Tài khoản của tôi
        </h1>
        <p className="text-text-muted m-0 max-w-[62ch] font-semibold">
          Cập nhật thông tin cá nhân và đổi mật khẩu.
        </p>
      </div>
      <AccountSettings />
    </>
  );
}

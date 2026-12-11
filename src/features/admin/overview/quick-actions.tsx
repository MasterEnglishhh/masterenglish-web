"use client";

import Link from "next/link";
import { Bell, BookOpen, FileText, FileUp, Image as ImageIcon, Layers, PlusCircle, Sliders, UserPlus } from "lucide-react";
import { useAuthSession } from "@/features/auth";

/** Lối tắt theo hai khu vực quản trị tách biệt (nội dung vs người dùng & hệ thống). */
export function QuickActions() {
  const { user } = useAuthSession();
  const roles = user?.roles ?? [];
  const isSystemAdmin = roles.includes("SYSTEM_ADMIN");
  const isContentAdmin = roles.includes("CONTENT_ADMIN");

  return (
    <section className="glass-card admin-card">
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">HAI KHU VỰC QUẢN TRỊ</span>
          <h2>
            Chọn phân khu <em>làm việc</em>
          </h2>
        </div>
      </div>
      <div className="admin-actions-grid">
        {isContentAdmin && (
          <>
            <Link href="/admin/content" className="btn-lime">
              <Layers size={16} aria-hidden="true" /> Quản trị nội dung
            </Link>
            <Link href="/admin/import" className="btn-primary">
              <FileUp size={16} aria-hidden="true" /> Nhập học liệu & đề
            </Link>
            <Link href="/admin/media" className="btn-ghost">
              <ImageIcon size={16} aria-hidden="true" /> Thư viện Media
            </Link>
          </>
        )}
        {isSystemAdmin && (
          <>
            <Link href="/admin/users" className="btn-primary">
              <UserPlus size={16} aria-hidden="true" /> Quản trị người dùng
            </Link>
            <Link href="/admin/system" className="btn-ghost">
              <Sliders size={16} aria-hidden="true" /> Chính sách & Nhật ký
            </Link>
            <Link href="/admin/notifications" className="btn-ghost">
              <Bell size={16} aria-hidden="true" /> Thông báo & Nhắc học
            </Link>
            {!isContentAdmin && (
              <>
                <Link href="/admin/content" className="btn-lime">
                  <PlusCircle size={16} aria-hidden="true" /> Kiểm duyệt học liệu
                </Link>
                <Link href="/admin/system" className="btn-ghost">
                  <FileText size={16} aria-hidden="true" /> Xem nhật ký kiểm toán
                </Link>
              </>
            )}
          </>
        )}
        {user?.roles.includes("LEARNER") && (
          <Link href="/learn/vocabulary" className="btn-ghost">
            <BookOpen size={16} aria-hidden="true" /> Góc nhìn học viên
          </Link>
        )}
      </div>
    </section>
  );
}

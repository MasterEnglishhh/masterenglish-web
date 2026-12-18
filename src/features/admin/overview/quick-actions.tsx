"use client";

import Link from "next/link";
import {
  Bell,
  BookOpen,
  FileText,
  FileUp,
  Image as ImageIcon,
  Layers,
  PlusCircle,
  Sliders,
  UserPlus,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useAuthSession } from "@/features/auth";

/** Lối tắt theo hai khu vực quản trị tách biệt (nội dung vs người dùng & hệ thống). */
export function QuickActions() {
  const { user } = useAuthSession();
  const roles = user?.roles ?? [];
  const isSystemAdmin = roles.includes("SYSTEM_ADMIN");
  const isContentAdmin = roles.includes("CONTENT_ADMIN");

  return (
    <section className="glass-card rounded-card-lg px-6 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-indigo-deep mb-1 block text-xs font-extrabold tracking-[0.14em] uppercase">
            HAI KHU VỰC QUẢN TRỊ
          </span>
          <h2 className="font-display text-ink m-0 text-lg font-black">
            Chọn phân khu <em className="text-indigo">làm việc</em>
          </h2>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {isContentAdmin && (
          <>
            <Link
              href="/admin/content"
              className={buttonVariants({ variant: "lime" })}
            >
              <Layers size={16} aria-hidden="true" /> Quản trị nội dung
            </Link>
            <Link
              href="/admin/import"
              className={buttonVariants({ variant: "primary" })}
            >
              <FileUp size={16} aria-hidden="true" /> Nhập học liệu &amp; đề
            </Link>
            <Link
              href="/admin/media"
              className={buttonVariants({ variant: "ghost" })}
            >
              <ImageIcon size={16} aria-hidden="true" /> Thư viện Media
            </Link>
          </>
        )}
        {isSystemAdmin && (
          <>
            <Link
              href="/admin/users"
              className={buttonVariants({ variant: "primary" })}
            >
              <UserPlus size={16} aria-hidden="true" /> Quản trị người dùng
            </Link>
            <Link
              href="/admin/system"
              className={buttonVariants({ variant: "ghost" })}
            >
              <Sliders size={16} aria-hidden="true" /> Chính sách &amp; Nhật ký
            </Link>
            <Link
              href="/admin/notifications"
              className={buttonVariants({ variant: "ghost" })}
            >
              <Bell size={16} aria-hidden="true" /> Thông báo &amp; Nhắc học
            </Link>
            {!isContentAdmin && (
              <>
                <Link
                  href="/admin/content"
                  className={buttonVariants({ variant: "lime" })}
                >
                  <PlusCircle size={16} aria-hidden="true" /> Kiểm duyệt học
                  liệu
                </Link>
                <Link
                  href="/admin/system"
                  className={buttonVariants({ variant: "ghost" })}
                >
                  <FileText size={16} aria-hidden="true" /> Xem nhật ký kiểm
                  toán
                </Link>
              </>
            )}
          </>
        )}
        {user?.roles.includes("LEARNER") && (
          <Link
            href="/learn/vocabulary"
            className={buttonVariants({ variant: "ghost" })}
          >
            <BookOpen size={16} aria-hidden="true" /> Góc nhìn học viên
          </Link>
        )}
      </div>
    </section>
  );
}

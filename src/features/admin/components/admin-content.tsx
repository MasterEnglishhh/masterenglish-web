"use client";

import Link from "next/link";
import { useAuthSession } from "@/features/auth";
import { useAdminContent } from "../hooks/use-admin-content";
import { ContentTable } from "./content/content-table";
import { SourcePermissions } from "./content/source-permissions";

export function AdminContent() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles.includes("CONTENT_ADMIN"));
  const {
    items,
    totalCount,
    totalPages,
    isLoading,
    error,
    filters,
    setFilters,
    refreshContent,
  } = useAdminContent();

  return (
    <div>
      <div className="admin-heading admin-heading-row">
        <div>
          <span className="admin-kicker">QUẢN TRỊ NỘI DUNG</span>
          <h1 className="admin-title">
            Kiểm duyệt <em>Học liệu</em>
          </h1>
          <p className="admin-description">
            Quản lý vòng đời nội dung từ vựng, bộ thẻ, ngữ pháp và bài luyện TOEIC: Bản nháp, Đang thẩm định, Đã duyệt, Đã xuất bản.
          </p>
        </div>
        {isContentAdmin && (
          <div className="admin-heading-actions">
            <Link href="/admin/import" className="btn-lime btn-sm">
              Nhập học liệu
            </Link>
            <Link href="/admin/media" className="btn-ghost btn-sm">
              Thư viện Media
            </Link>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="admin-alert">
          {error}
        </div>
      )}

      <ContentTable
        items={items}
        totalCount={totalCount}
        totalPages={totalPages}
        isLoading={isLoading}
        hasLoadError={Boolean(error)}
        filters={filters}
        onFilterChange={setFilters}
        onReload={refreshContent}
      />

      <SourcePermissions />
    </div>
  );
}

"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { buttonVariants } from "@/components/ui/button";
import { useAuthSession } from "@/features/auth";
import { useAdminContent } from "../hooks/use-admin-content";
import { ContentTable } from "./content-table";
import { SourcePermissions } from "./source-permissions";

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
    <div className="space-y-6">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            QUẢN TRỊ NỘI DUNG
          </span>
          <h1 className="font-display text-ink mt-1 text-3xl font-extrabold tracking-tight">
            Kiểm duyệt <em className="text-indigo italic">Học liệu</em>
          </h1>
          <p className="text-text-muted mt-1.5 max-w-2xl text-sm">
            Quản lý vòng đời nội dung từ vựng, bộ thẻ, ngữ pháp và bài luyện
            TOEIC.
          </p>
        </div>
        {isContentAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/import"
              className={buttonVariants({ variant: "lime", size: "sm" })}
            >
              Nhập học liệu
            </Link>
            <Link
              href="/admin/media"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Thư viện Media
            </Link>
          </div>
        )}
      </div>

      {error && (
        <ErrorState variant="inline" message={error} onRetry={refreshContent} />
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

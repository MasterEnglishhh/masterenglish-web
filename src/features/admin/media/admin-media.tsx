"use client";

import Link from "next/link";
import { useRef, type FormEvent } from "react";
import { Upload } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/ui/data-display/pagination";
import { useAuthSession } from "@/features/auth";
import { MediaCard } from "./media-card";
import { useAdminMedia } from "./use-admin-media";

export function AdminMedia() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const media = useAdminMedia(isContentAdmin);

  async function onUploadSubmit(e: FormEvent) {
    const ok = await media.handleUpload(e);
    if (ok && fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  if (!isContentAdmin) {
    const backHref = user?.roles?.includes("SYSTEM_ADMIN")
      ? "/admin/users"
      : "/learn";
    const backLabel = user?.roles?.includes("SYSTEM_ADMIN")
      ? "Về Quản trị người dùng"
      : "Về trang học";
    return (
      <div className="glass-card rounded-card-lg p-6">
        <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
          403 / QUYỀN BIÊN SOẠN
        </span>
        <h1 className="font-display text-ink mt-1 text-2xl font-extrabold">
          Cần vai trò CONTENT_ADMIN
        </h1>
        <p className="text-text-muted mt-1.5 text-sm">
          Tính năng Quản lý Media chỉ dành cho tài khoản có quyền CONTENT_ADMIN
          theo cấu hình backend.
        </p>
        <div className="mt-4">
          <Link
            href={backHref}
            className={buttonVariants({ variant: "primary" })}
          >
            {backLabel}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/content"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "mb-3",
          })}
        >
          ← Về Quản trị nội dung
        </Link>
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            THƯ VIỆN MEDIA
          </span>
          <h1 className="font-display text-ink mt-1 text-3xl font-extrabold tracking-tight">
            Tải lên & quản lý{" "}
            <em className="text-indigo italic">Ảnh & Âm thanh</em>
          </h1>
          <p className="text-text-muted mt-1.5 text-sm">
            Quy trình 3 bước an toàn để lấy Media UUID gắn vào câu hỏi TOEIC.
          </p>
        </div>
      </div>

      {media.error && <ErrorState variant="inline" message={media.error} />}

      <form
        onSubmit={onUploadSubmit}
        className="glass-card rounded-card-lg space-y-4 p-6"
      >
        <div>
          <label className="text-ink mb-1.5 block text-sm font-bold">
            Chọn tệp Media *
          </label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,audio/*"
            className="rounded-card-sm border-border-subtle text-ink w-full border bg-white p-2.5 text-sm"
            onChange={(e) => media.setFiles(Array.from(e.target.files ?? []))}
          />
        </div>
        {media.step && (
          <p role="status" className="text-text-muted text-sm">
            {media.step}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="lime" size="sm" disabled={media.busy}>
            <Upload size={14} aria-hidden="true" />{" "}
            {media.busy ? "Đang xử lý..." : "Tải lên Media"}
          </Button>
        </div>
      </form>

      {media.uploadStatus && (
        <section className="glass-card rounded-card-lg space-y-3 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <strong>Upload ID:</strong>{" "}
              <code className="bg-lavender/40 text-indigo-deep rounded px-1.5 py-0.5 font-mono text-xs break-all">
                {media.uploadStatus.uploadRequestId}
              </code>
              <Badge variant="neutral">{media.uploadStatus.status}</Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={media.busy}
              onClick={() => void media.refreshUpload()}
            >
              Kiểm tra trạng thái
            </Button>
          </div>
          {media.uploadStatus.mediaId && (
            <p className="text-text-muted text-sm">
              Media Asset ID:{" "}
              <code className="bg-lavender/40 text-indigo-deep rounded px-1.5 py-0.5 font-mono text-xs break-all">
                {media.uploadStatus.mediaId}
              </code>
            </p>
          )}
          {media.uploadStatus.failureCode && (
            <ErrorState
              variant="inline"
              message={`Upload thất bại (mã ${media.uploadStatus.failureCode}).`}
            />
          )}
        </section>
      )}

      <section
        className="glass-card rounded-card-lg min-w-0 space-y-4 overflow-hidden p-6"
        aria-labelledby="media-library"
      >
        <h2
          id="media-library"
          className="font-display text-ink text-xl font-extrabold"
        >
          Thư viện học liệu
        </h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input
            type="search"
            className="rounded-pill border-border-subtle text-ink focus:border-indigo h-11 w-full border bg-white px-4 text-sm focus:outline-none"
            aria-label="Tìm theo tên file"
            placeholder="Tìm theo tên file..."
            value={media.search}
            onChange={(e) => {
              media.setSearch(e.target.value);
              media.setPage(1);
            }}
          />
          <select
            className="rounded-pill border-border-subtle text-ink focus:border-indigo h-11 w-full max-w-full min-w-0 border bg-white px-4 text-sm font-semibold focus:outline-none sm:w-auto"
            aria-label="Lọc theo loại tệp"
            value={media.typeFilter}
            onChange={(e) => {
              media.setTypeFilter(e.target.value);
              media.setPage(1);
            }}
          >
            <option value="">Tất cả loại</option>
            <option value="IMAGE">Ảnh</option>
            <option value="AUDIO">Âm thanh</option>
          </select>
        </div>
        {media.libraryError && (
          <ErrorState
            variant="inline"
            message={media.libraryError}
            onRetry={media.loadLibrary}
          />
        )}
        {!media.library && !media.libraryError && (
          <p role="status">Đang tải thư viện...</p>
        )}
        {media.library?.items.length === 0 && (
          <EmptyState title="Chưa có tệp nào" />
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {media.library?.items.map((item) => (
            <MediaCard
              key={item.id}
              asset={item}
              busy={media.busy}
              confirming={media.confirmArchiveId === item.id}
              onArchive={(target) => void media.handleArchive(target)}
            />
          ))}
        </div>
        <Pagination
          label="Phân trang thư viện media"
          page={media.page}
          totalPages={media.library?.totalPages ?? 1}
          onChange={media.setPage}
        />
      </section>

      <form
        onSubmit={media.handleLookup}
        className="glass-card rounded-card-lg space-y-3 p-6"
      >
        <label className="text-ink block text-sm font-bold">
          Tra cứu Media Asset theo UUID
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            className="rounded-card-sm border-border-subtle text-ink focus:border-indigo h-11 min-w-0 flex-1 border bg-white px-3.5 text-sm focus:outline-none"
            value={media.lookupId}
            onChange={(e) => media.setLookupId(e.target.value)}
            placeholder="Nhập Media Asset UUID..."
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={media.busy}
          >
            Tra cứu
          </Button>
        </div>
        {media.asset && (
          <MediaCard
            asset={media.asset}
            busy={media.busy}
            confirming={media.confirmArchiveId === media.asset.id}
            onArchive={(target) => void media.handleArchive(target)}
          />
        )}
      </form>
    </div>
  );
}

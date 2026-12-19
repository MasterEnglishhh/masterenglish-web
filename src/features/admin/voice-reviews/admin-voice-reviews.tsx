"use client";

import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/data-display/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSession } from "@/features/auth";
import { useVoiceReviews } from "./use-voice-reviews";
import type { AdminVoiceStatus } from "./voice-reviews.model";
import { VoiceReviewCard } from "./voice-review-card";

const TABS: ReadonlyArray<{ value: AdminVoiceStatus | "ALL"; label: string }> =
  [
    { value: "PENDING", label: "Chờ chấm" },
    { value: "PASS", label: "Đạt" },
    { value: "NEEDS_PRACTICE", label: "Cần luyện lại" },
    { value: "ALL", label: "Tất cả" },
  ];

export function AdminVoiceReviews() {
  const { user } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles?.includes("CONTENT_ADMIN"));
  const {
    status,
    searchDraft,
    setSearchDraft,
    page,
    setPage,
    data,
    loading,
    error,
    reload,
    changeStatus,
    submitSearch,
    grade,
  } = useVoiceReviews(isContentAdmin);

  if (!isContentAdmin) {
    return (
      <section className="border-ink/10 rounded-3xl border bg-white/80 p-8 text-center">
        <p className="section-kicker">403 / TRUY CẬP GIỚI HẠN</p>
        <h1 className="text-ink mt-2 text-2xl font-bold">
          Chỉ quản trị nội dung mới có quyền chấm phát âm
        </h1>
        <p className="text-ink-soft mt-2 text-sm">
          Tài khoản hiện tại không có vai trò CONTENT_ADMIN để xem hoặc chấm bài
          thu âm của học viên.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <p className="section-kicker">QUẢN TRỊ NỘI DUNG / PHÁT ÂM</p>
        <h1 className="text-ink text-2xl font-extrabold">
          Chấm phát âm từ vựng
        </h1>
        <p className="text-ink-soft text-sm">
          Nghe bản thu của học viên, đối chiếu phát âm chuẩn và gửi nhận xét.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Lọc trạng thái chấm phát âm"
          className="flex flex-wrap gap-2"
        >
          {TABS.map((tab) => (
            <Button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              variant={status === tab.value ? "primary" : "secondary"}
              size="sm"
              onClick={() => changeStatus(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch();
          }}
        >
          <input
            type="search"
            aria-label="Tìm theo từ vựng hoặc học viên"
            placeholder="Tìm từ vựng hoặc email..."
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            className="rounded-pill border-ink/15 text-ink placeholder:text-ink-soft/70 focus:border-indigo h-9 w-56 border bg-white/90 px-3.5 text-sm focus:outline-none"
          />
          <Button type="submit" variant="secondary" size="sm">
            Tìm
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState title="Không có bài thu nào">
          Hàng đợi chấm phát âm theo bộ lọc hiện tại đang trống.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {data.items.map((item) => (
            <VoiceReviewCard key={item.id} item={item} onGrade={grade} />
          ))}

          {data.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={data.totalPages}
              onChange={setPage}
            />
          )}
        </div>
      )}
    </section>
  );
}

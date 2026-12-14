import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "../button";

interface PaginationProps {
  /** Trang hiện tại, đánh số từ 1. */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** Khóa nút khi đang tải. */
  busy?: boolean;
  /** Ghi đè khi máy chủ cho biết rõ còn trang sau hay không. */
  hasNext?: boolean;
  label?: string;
  /** Dòng tóm tắt bên trái (vd. "Hiển thị 10 / 42 tài khoản"). Có thì thanh luôn hiện. */
  summary?: ReactNode;
  className?: string;
}

/** Thanh phân trang dùng chung. Ẩn khi chỉ có một trang và không có dòng tóm tắt. */
export function Pagination({
  page,
  totalPages,
  onChange,
  busy = false,
  hasNext = page < totalPages,
  label = "Phân trang",
  summary,
  className,
}: PaginationProps) {
  if (totalPages <= 1 && page <= 1 && !summary) return null;
  return (
    <nav
      aria-label={label}
      className={cn(
        "pager text-text-muted mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 text-sm font-bold",
        className
      )}
    >
      {summary && <span className="pager-summary mr-auto">{summary}</span>}
      <div className="pager-controls flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5">
        <Button
          variant="ghost"
          size="sm"
          disabled={busy || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Trang trước
        </Button>
        <span aria-live="polite">
          Trang <strong>{page}</strong> /{" "}
          <strong>{Math.max(totalPages, 1)}</strong>
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy || !hasNext}
          onClick={() => onChange(page + 1)}
        >
          Trang tiếp
        </Button>
      </div>
    </nav>
  );
}

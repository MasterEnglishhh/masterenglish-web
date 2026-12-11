import type { ReactNode } from "react";
import { Search } from "lucide-react";

interface AdminFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  /** Nhãn đọc cho trình đọc màn hình. */
  searchLabel: string;
  placeholder: string;
  /** Các bộ lọc và nút hành động nằm bên phải ô tìm kiếm. */
  children?: ReactNode;
}

/** Thanh công cụ của bảng quản trị: ô tìm kiếm bên trái, bộ lọc và hành động bên phải. */
export function AdminFilterBar({
  search,
  onSearchChange,
  searchLabel,
  placeholder,
  children,
}: AdminFilterBarProps) {
  return (
    <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card-md border border-[var(--glass-line)] bg-white/85 p-3 shadow-sm">
      <label className="flex min-w-0 w-full items-center gap-2.5 rounded-pill border border-border-subtle bg-white px-4 py-2.5 text-text-muted focus-within:border-indigo sm:w-auto sm:min-w-60 sm:flex-1">
        <Search size={16} aria-hidden="true" className="shrink-0" />
        <input
          type="text"
          className="min-w-0 w-full border-0 bg-transparent text-sm text-ink placeholder:text-text-muted focus:outline-none"
          placeholder={placeholder}
          aria-label={searchLabel}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>
      <div className="flex min-w-0 w-full flex-wrap items-center gap-2 sm:w-auto">
        {children}
      </div>
    </div>
  );
}

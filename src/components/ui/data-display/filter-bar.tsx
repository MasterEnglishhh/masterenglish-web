import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "../button";

export interface FilterBarProps {
  label?: string;
  onReset?: () => void;
  resetLabel?: string;
  hasActiveFilters?: boolean;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function FilterBar({
  label = "Bộ lọc",
  onReset,
  resetLabel = "Xóa bộ lọc",
  hasActiveFilters = false,
  actions,
  className,
  children,
}: FilterBarProps) {
  return (
    <section
      aria-label={label}
      className={cn(
        "rounded-card-md flex flex-wrap items-end justify-between gap-3 border border-[var(--glass-line)] bg-[var(--glass-bg-solid)] p-4 shadow-sm",
        className
      )}
    >
      <div className="flex flex-1 flex-wrap items-end gap-3">{children}</div>
      {(hasActiveFilters || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && onReset && (
            <Button variant="ghost" size="sm" onClick={onReset}>
              {resetLabel}
            </Button>
          )}
          {actions}
        </div>
      )}
    </section>
  );
}

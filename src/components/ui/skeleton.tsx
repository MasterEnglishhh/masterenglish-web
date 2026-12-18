import { cn } from "@/lib/cn";

type SkeletonVariant = "line" | "line-lg" | "line-sm" | "card";

const variantClass: Record<SkeletonVariant, string> = {
  line: "h-4 w-4/5 rounded-lg",
  "line-lg": "h-[52px] w-full rounded-card-sm",
  "line-sm": "h-4 w-[55%] rounded-lg",
  card: "h-[220px] w-full rounded-card-lg",
};

/** Khối giữ chỗ khi đang tải. Ẩn khỏi trình đọc màn hình; nơi dùng tự gắn role="status" cho cả vùng. */
export function Skeleton({
  variant = "line",
  className,
}: {
  variant?: SkeletonVariant;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton bg-ink/10 animate-pulse motion-reduce:animate-none",
        variantClass[variant],
        className
      )}
    />
  );
}

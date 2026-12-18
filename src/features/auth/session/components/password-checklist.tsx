import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { PasswordRule } from "../model/password-rules";

/** Thanh tiến độ và danh sách điều kiện mật khẩu; mục đạt chuyển sang màu xanh. `children` là ghi chú ngắn bên dưới. */
export function PasswordChecklist({
  rules,
  children,
}: {
  rules: PasswordRule[];
  children?: ReactNode;
}) {
  const fulfilled = rules.filter((rule) => rule.met).length;
  return (
    <div className="rounded-card-sm border-border-subtle grid gap-2 border bg-white/75 p-3.5 text-xs">
      <div className="flex gap-1.5" aria-hidden="true">
        <span
          className={cn(
            "rounded-pill h-1.5 flex-1 transition-colors",
            fulfilled >= 1 ? "bg-success" : "bg-line"
          )}
        />
        <span
          className={cn(
            "rounded-pill h-1.5 flex-1 transition-colors",
            fulfilled >= 2 ? "bg-success" : "bg-line"
          )}
        />
      </div>
      <ul
        aria-label="Yêu cầu mật khẩu"
        className="m-0 grid list-none gap-1.5 p-0"
      >
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5 font-bold",
              rule.met ? "text-success-ink" : "text-text-muted"
            )}
          >
            <Check size={13} aria-hidden="true" />
            <span>
              {rule.label}
              <span className="sr-only">
                {rule.met ? ": đã đạt" : ": chưa đạt"}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {children && (
        <p className="text-text-muted m-0 font-semibold">{children}</p>
      )}
    </div>
  );
}

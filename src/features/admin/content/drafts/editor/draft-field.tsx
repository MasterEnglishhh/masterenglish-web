import type { ReactNode } from "react";

export const ADMIN_SELECT_CLASS =
  "h-11 w-full rounded-card-sm border-[1.5px] border-border-subtle bg-white px-3.5 text-sm font-semibold text-ink focus:border-indigo focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

export const ADMIN_FIELDSET_CLASS =
  "space-y-3 rounded-card-md border border-[var(--glass-line)] bg-white/75 p-4";

export const ADMIN_NOTE_CLASS =
  "m-0 text-xs font-semibold leading-relaxed text-text-muted";

export const ADMIN_CODE_CLASS =
  "rounded bg-lavender/45 px-1.5 py-0.5 font-mono text-xs font-bold text-indigo-deep";

export const ADMIN_LIST_CLASS =
  "m-0 grid list-none gap-2 rounded-card-sm border border-[var(--glass-line)] bg-white/70 p-2.5 text-sm";

/** Một ô nhập của biểu mẫu soạn nội dung: nhãn bao quanh điều khiển nên được gắn đúng cho trình đọc màn hình. */
export function DraftField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-ink block text-sm font-extrabold">{label}</span>
      {children}
    </label>
  );
}

/** Hai ô nhập cạnh nhau. */
export function DraftRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 sm:grid-cols-2">{children}</div>;
}

export const CEFR_OPTIONS = [
  ["A1", "A1 - Căn bản"],
  ["A2", "A2 - Sơ cấp"],
  ["B1", "B1 - Trung cấp"],
  ["B2", "B2 - Trung cao cấp"],
  ["C1", "C1 - Cao cấp"],
  ["C2", "C2 - Thành thạo"],
] as const;

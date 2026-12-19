/** Trạng thái lưu của một biểu mẫu và dòng thông báo kết quả của nó. */
export type SaveStatus =
  | { kind: "idle" | "saving" }
  | { kind: "saved"; message: string }
  | {
      kind: "error";
      error: {
        message: string;
        status?: number;
        fieldErrors?: Record<string, string>;
      };
    };

export function StatusLine({ status }: { status: SaveStatus }) {
  if (status.kind === "saved") {
    return (
      <p
        className="rounded-card-sm border-mint bg-mint/55 text-success-ink m-0 border px-3.5 py-2.5 text-sm font-bold"
        role="status"
      >
        ✓ {status.message}
      </p>
    );
  }
  if (status.kind === "error") {
    return (
      <p
        className="rounded-card-sm bg-danger-soft text-danger-ink m-0 border border-[rgba(192,57,43,0.22)] px-3.5 py-2.5 text-sm font-bold"
        role="alert"
      >
        {status.error.message}
      </p>
    );
  }
  return null;
}

export function fieldError(status: SaveStatus, field: string) {
  return status.kind === "error"
    ? status.error.fieldErrors?.[field]
    : undefined;
}

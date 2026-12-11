import { History } from "lucide-react";
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS } from "../shared/labels.model";
import type { RecentActivity } from "./overview.model";

export function ActivityStream({ activities }: { activities: RecentActivity[] }) {
  return (
    <section className="glass-card rounded-card-lg px-6 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="mb-1 block text-xs font-extrabold tracking-[0.14em] text-indigo-deep uppercase">
            NHẬT KÝ VẬN HÀNH
          </span>
          <h2 className="m-0 font-display text-lg font-black text-ink">
            Hoạt động quản trị <em className="text-indigo">gần đây</em>
          </h2>
        </div>
      </div>
      <div className="grid gap-3">
        {activities.map((act) => (
          <div
            key={act.id}
            className="flex items-start gap-3.5 rounded-card-md border border-[var(--glass-line)] bg-white/80 p-3.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card-sm bg-lavender text-indigo-deep">
              <History size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink">
                <strong>{AUDIT_ACTION_LABELS[act.action] ?? act.action}</strong>
                <time className="text-xs font-semibold text-text-muted" dateTime={act.timestamp}>
                  {new Date(act.timestamp).toLocaleString("vi-VN")}
                </time>
              </div>
              <p className="m-0 text-xs font-medium text-text-muted">
                Đối tượng: <strong className="text-ink">{AUDIT_ENTITY_LABELS[act.target] ?? act.target}</strong> · Thực hiện bởi:{" "}
                {act.actorName} ({act.actorEmail})
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

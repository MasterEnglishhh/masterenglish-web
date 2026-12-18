import { History } from "lucide-react";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ENTITY_LABELS,
} from "../shared/labels.model";
import type { RecentActivity } from "./overview.model";

export function ActivityStream({
  activities,
}: {
  activities: RecentActivity[];
}) {
  return (
    <section className="glass-card rounded-card-lg px-6 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-indigo-deep mb-1 block text-xs font-extrabold tracking-[0.14em] uppercase">
            NHẬT KÝ VẬN HÀNH
          </span>
          <h2 className="font-display text-ink m-0 text-lg font-black">
            Hoạt động quản trị <em className="text-indigo">gần đây</em>
          </h2>
        </div>
      </div>
      <div className="grid gap-3">
        {activities.map((act) => (
          <div
            key={act.id}
            className="rounded-card-md flex items-start gap-3.5 border border-[var(--glass-line)] bg-white/80 p-3.5"
          >
            <span className="rounded-card-sm bg-lavender text-indigo-deep flex h-9 w-9 shrink-0 items-center justify-center">
              <History size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-ink flex flex-wrap items-center justify-between gap-2 text-sm">
                <strong>{AUDIT_ACTION_LABELS[act.action] ?? act.action}</strong>
                <time
                  className="text-text-muted text-xs font-semibold"
                  dateTime={act.timestamp}
                >
                  {new Date(act.timestamp).toLocaleString("vi-VN")}
                </time>
              </div>
              <p className="text-text-muted m-0 text-xs font-medium">
                Đối tượng:{" "}
                <strong className="text-ink">
                  {AUDIT_ENTITY_LABELS[act.target] ?? act.target}
                </strong>{" "}
                · Thực hiện bởi: {act.actorName} ({act.actorEmail})
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

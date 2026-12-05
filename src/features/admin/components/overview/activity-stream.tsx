import { History } from "lucide-react";
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS } from "../../data/audit-labels";
import type { RecentActivity } from "../../types/admin";

export function ActivityStream({ activities }: { activities: RecentActivity[] }) {
  return (
    <section className="glass-card admin-card">
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">NHẬT KÝ VẬN HÀNH</span>
          <h2>
            Hoạt động quản trị <em>gần đây</em>
          </h2>
        </div>
      </div>
      <div className="admin-list">
        {activities.map((act) => (
          <div key={act.id} className="admin-list-item">
            <span className="admin-list-icon">
              <History size={18} aria-hidden="true" />
            </span>
            <div className="admin-list-body">
              <div className="admin-list-top">
                <strong>{AUDIT_ACTION_LABELS[act.action] ?? act.action}</strong>
                <time className="admin-time" dateTime={act.timestamp}>
                  {new Date(act.timestamp).toLocaleString("vi-VN")}
                </time>
              </div>
              <p>
                Đối tượng: <strong>{AUDIT_ENTITY_LABELS[act.target] ?? act.target}</strong> · Thực hiện bởi:{" "}
                {act.actorName} ({act.actorEmail})
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

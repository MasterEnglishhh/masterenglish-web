import {
  BookOpen,
  Cpu,
  Database,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { AdminKPI } from "../overview.model";

const iconMap = {
  users: Users,
  "book-open": BookOpen,
  database: Database,
  "shield-check": ShieldCheck,
  sparkles: Sparkles,
  cpu: Cpu,
};

export function KpiCard({ kpi }: { kpi: AdminKPI }) {
  const IconComponent =
    iconMap[kpi.iconName as keyof typeof iconMap] || ShieldCheck;

  return (
    <div className="glass-card rounded-card-lg flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-text-muted text-sm font-extrabold">
          {kpi.title}
        </span>
        <div className="rounded-card-sm bg-lavender text-indigo-deep flex h-10 w-10 shrink-0 items-center justify-center">
          <IconComponent size={20} strokeWidth={2.2} aria-hidden="true" />
        </div>
      </div>

      <div className="font-display text-ink text-[2rem] leading-none font-black">
        {kpi.value}
      </div>

      <div className="text-text-muted text-xs font-bold">
        {kpi.changePercent !== undefined && (
          <span
            className={cn(
              "rounded-pill inline-flex items-center gap-1 px-2.5 py-1",
              kpi.trendDirection === "up"
                ? "bg-mint text-success-ink"
                : "bg-lavender/65 text-indigo-deep"
            )}
          >
            <TrendingUp size={14} aria-hidden="true" />
            {kpi.trendText}
          </span>
        )}
        {kpi.subValue && !kpi.changePercent && <span>{kpi.subValue}</span>}
      </div>
    </div>
  );
}

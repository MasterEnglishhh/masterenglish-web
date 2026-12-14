"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/overlays/dialog";
import { Switch } from "@/components/ui/forms/switch";
import type { FeatureFlag, SystemResource } from "../system.model";
import { SystemSectionStatus } from "./system-section-status";

interface FeatureFlagsPanelProps {
  flags: SystemResource<FeatureFlag[]>;
  pendingFlags: ReadonlySet<string>;
  flagErrors: ReadonlyMap<string, string>;
  onToggle: (key: string) => void;
}

export function FeatureFlagsPanel({
  flags,
  pendingFlags,
  flagErrors,
  onToggle,
}: FeatureFlagsPanelProps) {
  const [confirming, setConfirming] = useState<FeatureFlag | null>(null);
  // Cờ chỉ-đọc không đổi được hành vi nào, hiện ra chỉ gây hiểu nhầm.
  const controllable = flags.data?.filter(
    (flag) => flag.controllable !== false
  );
  const action = confirming?.enabled ? "Tắt" : "Bật";

  return (
    <section className="glass-card rounded-card-lg mb-6 min-w-0 overflow-hidden p-6">
      <div className="mb-4">
        <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
          ĐIỀU PHỐI TÍNH NĂNG
        </span>
        <h2 className="font-display text-ink mt-1 text-xl font-extrabold">
          Cờ tính năng hệ thống{" "}
          <em className="text-indigo italic">(Feature Flags)</em>
        </h2>
        <p className="text-text-muted mt-1 text-sm">
          Thay đổi áp dụng cho toàn hệ thống và được ghi vào sổ kiểm toán.
        </p>
      </div>
      <SystemSectionStatus
        resource={flags}
        loadingLabel="Đang tải cờ tính năng..."
        retryDisabled={pendingFlags.size > 0}
      />
      {controllable?.length === 0 && (
        <EmptyState className="mt-4" title="Chưa có cờ nào bật tắt được" />
      )}
      <div className="mt-4 grid gap-3">
        {controllable?.map((flag) => {
          const error = flagErrors.get(flag.key);
          const busy = flags.isLoading || pendingFlags.has(flag.key);
          return (
            <div
              key={flag.key}
              className="rounded-card-md border-border-subtle flex flex-wrap items-center justify-between gap-4 border bg-white/85 p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-ink text-sm font-extrabold">
                    {flag.name}
                  </strong>
                  <Badge variant="indigo">{flag.category}</Badge>
                </div>
                <p className="text-text-muted text-sm">{flag.description}</p>
                <span className="text-text-muted block text-xs">
                  Mã cờ:{" "}
                  <code className="bg-lavender/40 text-indigo-deep rounded px-1.5 py-0.5 font-mono text-[11px]">
                    {flag.key}
                  </code>{" "}
                  · Cập nhật{" "}
                  {new Date(flag.updatedAt).toLocaleDateString("vi-VN")}
                </span>
                {error && <ErrorState variant="inline" message={error} />}
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-text-muted text-xs font-bold"
                  aria-hidden="true"
                >
                  {flag.enabled ? "Đang bật" : "Đang tắt"}
                </span>
                <Switch
                  checked={flag.enabled}
                  disabled={busy}
                  aria-busy={pendingFlags.has(flag.key)}
                  aria-label={flag.name}
                  onCheckedChange={() => setConfirming(flag)}
                  thumbContent={
                    flag.enabled ? (
                      <Check size={14} strokeWidth={3} />
                    ) : (
                      <X size={14} strokeWidth={3} />
                    )
                  }
                />
              </div>
            </div>
          );
        })}
      </div>
      {confirming && (
        <Dialog
          kicker="XÁC NHẬN THAY ĐỔI"
          title={`${action} ${confirming.name}?`}
          description={
            <p className="text-text-muted text-sm">
              {confirming.description} Thay đổi áp dụng cho toàn hệ thống.
            </p>
          }
          onClose={() => setConfirming(null)}
        >
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(null)}
            >
              Hủy bỏ
            </Button>
            <Button
              variant={confirming.enabled ? "danger" : "primary"}
              size="sm"
              onClick={() => {
                onToggle(confirming.key);
                setConfirming(null);
              }}
            >
              {action} tính năng
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

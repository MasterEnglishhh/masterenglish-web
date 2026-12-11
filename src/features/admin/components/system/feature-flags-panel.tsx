"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import type { FeatureFlag, SystemResource } from "../../types/system-policy";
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
  const controllable = flags.data?.filter((flag) => flag.controllable !== false);
  const action = confirming?.enabled ? "Tắt" : "Bật";

  return (
    <section className="glass-card admin-card">
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">ĐIỀU PHỐI TÍNH NĂNG</span>
          <h2>
            Cờ tính năng hệ thống <em>(Feature Flags)</em>
          </h2>
          <p className="admin-card-note">
            Thay đổi áp dụng cho toàn hệ thống và được ghi vào sổ kiểm toán.
          </p>
        </div>
      </div>
      <SystemSectionStatus
        resource={flags}
        loadingLabel="Đang tải cờ tính năng..."
        retryDisabled={pendingFlags.size > 0}
      />
      {controllable?.length === 0 && (
        <EmptyState className="admin-empty" title="Chưa có cờ nào bật tắt được" />
      )}
      <div className="admin-list">
        {controllable?.map((flag) => {
          const error = flagErrors.get(flag.key);
          return (
            <div key={flag.key} className="flag-row">
              <div className="flag-info">
                <div className="flag-title">
                  <strong>{flag.name}</strong>
                  <span className="flag-category">{flag.category}</span>
                </div>
                <p>{flag.description}</p>
                <span className="flag-key">
                  Mã cờ: <code className="admin-code">{flag.key}</code> · Cập nhật{" "}
                  {new Date(flag.updatedAt).toLocaleDateString("vi-VN")}
                </span>
                {error && <ErrorState variant="inline" message={error} />}
              </div>
              <span className="flag-state" aria-hidden="true">
                {flag.enabled ? "Đang bật" : "Đang tắt"}
              </span>
              <button
                type="button"
                role="switch"
                className="flag-switch"
                onClick={() => setConfirming(flag)}
                aria-checked={flag.enabled}
                aria-busy={pendingFlags.has(flag.key)}
                disabled={flags.isLoading || pendingFlags.has(flag.key)}
                aria-label={flag.name}
              >
                <span className="flag-switch-track">
                  <span className="flag-switch-thumb">
                    {flag.enabled ? (
                      <Check size={14} strokeWidth={3} />
                    ) : (
                      <X size={14} strokeWidth={3} />
                    )}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {confirming && (
        <Dialog
          kicker="XÁC NHẬN THAY ĐỔI"
          title={`${action} ${confirming.name}?`}
          description={
            <p className="admin-modal-note">
              {confirming.description} Thay đổi áp dụng cho toàn hệ thống.
            </p>
          }
          onClose={() => setConfirming(null)}
        >
          <div className="admin-form-actions">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setConfirming(null)}
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              className={confirming.enabled ? "btn-danger-soft btn-sm" : "btn-primary btn-sm"}
              onClick={() => {
                onToggle(confirming.key);
                setConfirming(null);
              }}
            >
              {action} tính năng
            </button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

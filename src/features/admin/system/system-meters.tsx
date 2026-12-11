import { Database, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import type { AiQuotaMetric, StorageQuota, SystemResource } from "./system.model";
import { SystemSectionStatus } from "./system-section-status";

interface SystemMetersProps {
  storage: SystemResource<StorageQuota>;
  ai: SystemResource<AiQuotaMetric[]>;
}

const formatCount = new Intl.NumberFormat("vi-VN");

export function SystemMeters({ storage, ai }: SystemMetersProps) {
  const quota = storage.data;
  return (
    <div className="mb-6 grid min-w-0 gap-5 lg:grid-cols-2">
      <section className="glass-card min-w-0 overflow-hidden rounded-card-lg p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-peach text-ink">
              <Database size={18} aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Cloudflare R2 Storage
            </h2>
          </div>
          {quota && (
            <span className="font-display text-lg font-extrabold text-indigo-deep">
              {quota.percentUsed}%
            </span>
          )}
        </div>
        <SystemSectionStatus
          resource={storage}
          loadingLabel="Đang tải dung lượng lưu trữ..."
        />
        {quota && (
          <div className="mt-4">
            <div
              className="h-3 overflow-hidden rounded-pill bg-ink/8"
              role="img"
              aria-label={`Đã dùng ${quota.percentUsed}% dung lượng`}
            >
              <span
                className="block h-full rounded-pill bg-indigo transition-[width]"
                style={{ width: `${Math.min(quota.percentUsed, 100)}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs text-text-muted">
              <span>
                Đã dùng <strong className="text-ink">{quota.usedFormatted}</strong>
              </span>
              <span>Định mức {quota.limitFormatted}</span>
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Bucket{" "}
              <code className="rounded bg-lavender/40 px-1.5 py-0.5 font-mono text-[11px] text-indigo-deep">
                {quota.bucket}
              </code>{" "}
              · {formatCount.format(quota.filesCount)} tệp âm thanh và hình ảnh
            </p>
          </div>
        )}
      </section>

      <section className="glass-card min-w-0 overflow-hidden rounded-card-lg p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender-wash text-indigo-deep">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Hạn ngạch AI hằng ngày
            </h2>
          </div>
        </div>
        <SystemSectionStatus
          resource={ai}
          loadingLabel="Đang tải hạn ngạch AI..."
        />
        {ai.data?.length === 0 && (
          <EmptyState
            className="mt-4"
            title="Chưa có dữ liệu hạn ngạch AI"
          />
        )}
        {ai.data && ai.data.length > 0 && (
          <div className="mt-4 grid gap-4">
            {ai.data.map((metric) => (
              <div key={`${metric.provider}/${metric.model}`}>
                <div className="flex items-center justify-between text-sm">
                  <span>
                    <strong className="text-ink">{metric.provider}</strong> ·{" "}
                    {metric.model}
                  </span>
                  <span className="font-extrabold text-indigo-deep">
                    {metric.percentUsed}%
                  </span>
                </div>
                <div
                  className="mt-1.5 h-3 overflow-hidden rounded-pill bg-ink/8"
                  role="img"
                  aria-label={`Đã dùng ${metric.percentUsed}% hạn ngạch`}
                >
                  <span
                    className="block h-full rounded-pill bg-lime-deep transition-[width]"
                    style={{ width: `${Math.min(metric.percentUsed, 100)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
                  <span>
                    Đã dùng{" "}
                    <strong className="text-ink">
                      {formatCount.format(metric.dailyTokenUsage)}
                    </strong>{" "}
                    token
                  </span>
                  <span>
                    Hạn mức {formatCount.format(metric.dailyTokenLimit)}{" "}
                    token/ngày
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  Đặt lại sau {metric.resetHours} giờ
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

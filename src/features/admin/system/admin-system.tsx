"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { RequireSystemAdmin } from "../shell/require-admin";
import { AiQuotaPanel } from "./panels/ai-quota-panel";
import { AuditLogsTable } from "./audit-logs-table";
import { FeatureFlagsPanel } from "./panels/feature-flags-panel";
import { SystemMeters } from "./panels/system-meters";
import { useAdminSystem } from "./use-admin-system";

export function AdminSystem() {
  return (
    <RequireSystemAdmin>
      <AdminSystemContent />
    </RequireSystemAdmin>
  );
}

function AdminSystemContent() {
  const {
    storage,
    ai,
    flags,
    logs,
    logSearch,
    setLogSearch,
    selectedEntity,
    setSelectedEntity,
    logPage,
    setLogPage,
    pendingFlags,
    flagErrors,
    toggleFeatureFlag,
  } = useAdminSystem();

  const aiFlagEnabled = flags.data?.find(
    (f) => f.key === "ai_tutor_chat"
  )?.enabled;

  return (
    <div>
      <Link
        href="/admin/users"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "mb-3",
        })}
      >
        ← Về Quản trị người dùng
      </Link>
      <div className="mb-6">
        <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
          CHÍNH SÁCH, QUOTA & AN TOÀN
        </span>
        <h1 className="font-display text-ink mt-1 text-3xl font-extrabold tracking-tight">
          Cấu hình Hệ thống &{" "}
          <em className="text-indigo italic">Sổ cái Kiểm toán</em>
        </h1>
        <p className="text-text-muted mt-1.5 max-w-2xl text-sm">
          Điều chỉnh cờ tính năng động, giám sát định mức lưu trữ Cloudflare R2,
          hạn ngạch token trí tuệ nhân tạo (AI) và theo dõi nhật ký kiểm toán
          bất biến.
        </p>
      </div>

      <SystemMeters storage={storage} ai={ai} />

      <FeatureFlagsPanel
        flags={flags}
        pendingFlags={pendingFlags}
        flagErrors={flagErrors}
        onToggle={toggleFeatureFlag}
      />
      <AiQuotaPanel flagRefreshKey={aiFlagEnabled} />

      <AuditLogsTable
        logs={logs}
        search={logSearch}
        onSearchChange={setLogSearch}
        selectedEntity={selectedEntity}
        onEntityChange={setSelectedEntity}
        page={logPage}
        onPageChange={setLogPage}
      />
    </div>
  );
}

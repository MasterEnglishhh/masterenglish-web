"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { useMemo } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import type { PageResponse } from "@/lib/http/http";
import { AdminFilterBar } from "../shared/admin-filter-bar";
import { AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS } from "../shared/labels.model";
import type {
  AuditEntityFilter,
  AuditLogEntry,
  SystemResource,
} from "./system.model";
import { SystemSectionStatus } from "./system-section-status";

interface AuditLogsTableProps {
  logs: SystemResource<PageResponse<AuditLogEntry>>;
  search: string;
  onSearchChange: (search: string) => void;
  selectedEntity: AuditEntityFilter;
  onEntityChange: (entity: AuditEntityFilter) => void;
  page: number;
  onPageChange: (page: number) => void;
}

function SeverityIcon({ severity }: { severity: AuditLogEntry["severity"] }) {
  if (severity === "CRITICAL") {
    return (
      <ShieldAlert
        size={14}
        className="shrink-0 text-danger-ink"
        aria-label="Nghiêm trọng"
      />
    );
  }
  if (severity === "WARNING") {
    return (
      <AlertTriangle
        size={14}
        className="shrink-0 text-warning-ink"
        aria-label="Cảnh báo"
      />
    );
  }
  return (
    <Info
      size={14}
      className="shrink-0 text-indigo-deep"
      aria-label="Thông tin"
    />
  );
}

const COLUMNS: ColumnDef<AuditLogEntry, unknown>[] = [
  {
    id: "timestamp",
    header: "Mức độ / Thời gian",
    cell: ({ row }) => {
      const log = row.original;
      return (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <SeverityIcon severity={log.severity} />
          <span className="text-xs font-medium text-text-muted">
            {new Date(log.timestamp).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            {new Date(log.timestamp).toLocaleDateString("vi-VN")}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "actorEmail",
    header: "Người thực hiện",
    cell: ({ row }) => (
      <span className="font-bold text-ink">{row.original.actorEmail}</span>
    ),
  },
  {
    id: "action",
    header: "Hành động",
    cell: ({ row }) => (
      <Badge variant="neutral" title={row.original.action}>
        {AUDIT_ACTION_LABELS[row.original.action] ?? row.original.action}
      </Badge>
    ),
  },
  {
    id: "entity",
    header: "Đối tượng",
    cell: ({ row }) => (
      <span className="font-semibold text-ink">
        {AUDIT_ENTITY_LABELS[row.original.entityType] ?? row.original.entityType}
        {row.original.entityId && ` · ${row.original.entityId}`}
      </span>
    ),
  },
  {
    accessorKey: "details",
    header: "Chi tiết tác động",
    cell: ({ row }) => (
      <span className="text-xs text-text-muted">{row.original.details}</span>
    ),
  },
  {
    id: "ipAddress",
    header: "Địa chỉ IP",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-text-muted">
        {row.original.ipAddress ?? "—"}
      </span>
    ),
  },
];

export function AuditLogsTable({
  logs,
  search,
  onSearchChange,
  selectedEntity,
  onEntityChange,
  page,
  onPageChange,
}: AuditLogsTableProps) {
  const confirmed = logs.data;
  const rows = useMemo(() => confirmed?.items ?? [], [confirmed?.items]);

  return (
    <section className="glass-card min-w-0 overflow-hidden rounded-card-lg p-6">
      <div className="mb-4">
        <span className="text-xs font-extrabold tracking-[0.14em] text-indigo-deep uppercase">
          NHẬT KÝ KIỂM TOÁN
        </span>
        <h2 className="mt-1 font-display text-xl font-extrabold text-ink">
          Sổ cái kiểm toán hệ thống{" "}
          <em className="italic text-indigo">(Audit Ledger)</em>
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Ghi lại thao tác quản trị: phân quyền, khóa tài khoản, cấu hình và
          vòng đời nội dung. Đăng nhập của người dùng không được ghi ở đây.
        </p>
      </div>
      <AdminFilterBar
        search={search}
        onSearchChange={onSearchChange}
        searchLabel="Tìm trong nhật ký kiểm toán"
        placeholder="Tìm theo hành động hoặc lý do..."
      >
        <select
          className="h-11 w-full min-w-0 max-w-full rounded-pill border border-border-subtle bg-white px-4 text-sm font-semibold text-ink focus:border-indigo focus:outline-none sm:w-auto"
          aria-label="Lọc theo đối tượng tác động"
          value={selectedEntity}
          onChange={(e) => onEntityChange(e.target.value as AuditEntityFilter)}
        >
          <option value="ALL">Tất cả đối tượng tác động</option>
          {Object.entries(AUDIT_ENTITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label} ({value})
            </option>
          ))}
        </select>
      </AdminFilterBar>
      <SystemSectionStatus
        resource={logs}
        loadingLabel="Đang tải nhật ký kiểm toán..."
      />
      {confirmed?.items.length === 0 && (
        <EmptyState className="mt-4" title="Không tìm thấy bản ghi kiểm toán" />
      )}
      {confirmed && (confirmed.items.length > 0 || page > 1) && (
        <DataTable
          label="Bảng nhật ký kiểm toán"
          data={rows}
          columns={COLUMNS}
          getRowId={(log) => log.id}
          footer={
            <Pagination
              className="border-t border-ink/6 px-5 py-3.5"
              label="Phân trang nhật ký kiểm toán"
              page={page}
              totalPages={confirmed.totalPages}
              hasNext={confirmed.hasNext}
              busy={logs.isLoading || Boolean(logs.error)}
              onChange={onPageChange}
              summary={
                <>
                  Hiển thị <strong>{confirmed.items.length}</strong> /{" "}
                  <strong>{confirmed.totalItems}</strong> bản ghi
                </>
              }
            />
          }
        />
      )}
    </section>
  );
}

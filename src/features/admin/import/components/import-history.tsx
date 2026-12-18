"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-display/data-table";
import { Pagination } from "@/components/ui/data-display/pagination";
import type { PageResponse } from "@/lib/http/http";
import { fetchImportJobs } from "../import.api";
import type { ImportJobView } from "../import.model";

/** `version` đổi thì tải lại trang đang xem (sau khi tạo hoặc xác nhận lượt import). */
export function ImportHistory({
  version,
  busy,
  onOpen,
}: {
  version: string;
  busy: boolean;
  onOpen: (jobId: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PageResponse<ImportJobView> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchImportJobs(page - 1);
    if (result.ok) {
      setData(result.data);
      setError(null);
    } else {
      setError(result.error.message);
    }
  }, [page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải lịch sử khi đổi trang hoặc có lượt mới
    void load();
  }, [load, version]);

  const columns = useMemo<ColumnDef<ImportJobView, unknown>[]>(
    () => [
      {
        accessorKey: "originalFilename",
        header: "Tệp",
        cell: ({ row }) => (
          <span className="text-ink font-bold">
            {row.original.originalFilename}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Trạng thái",
        cell: ({ row }) => (
          <Badge variant="neutral">{row.original.status}</Badge>
        ),
      },
      {
        accessorKey: "totalRows",
        header: "Số dòng",
      },
      {
        id: "createdAt",
        header: "Tạo lúc",
        cell: ({ row }) => (
          <span className="text-text-muted text-xs">
            {new Date(row.original.createdAt).toLocaleString("vi-VN")}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Thao tác",
        meta: { headerClassName: "text-right", cellClassName: "text-right" },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onOpen(row.original.id)}
          >
            Mở đợt
          </Button>
        ),
      },
    ],
    [busy, onOpen]
  );

  return (
    <section
      className="glass-card rounded-card-lg min-w-0 space-y-4 overflow-hidden p-6"
      aria-labelledby="import-history"
    >
      <h2
        id="import-history"
        className="font-display text-ink text-xl font-extrabold"
      >
        Các đợt import
      </h2>
      {error && <ErrorState variant="inline" message={error} onRetry={load} />}
      {!data && !error && <p role="status">Đang tải lịch sử import...</p>}
      {data?.items.length === 0 && (
        <EmptyState title="Chưa có lượt import nào" />
      )}
      {data && data.items.length > 0 && (
        <DataTable
          label="Bảng lịch sử import"
          data={data.items}
          columns={columns}
          getRowId={(job) => job.id}
        />
      )}
      <Pagination
        label="Phân trang lịch sử import"
        page={page}
        totalPages={data?.totalPages ?? 1}
        onChange={setPage}
      />
    </section>
  );
}

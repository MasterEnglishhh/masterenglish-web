"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Pagination } from "@/components/ui/pagination";
import type { PageResponse } from "@/lib/http/http";
import {
  fetchImportJobs,
  type ImportJobView,
} from "../lib/admin-import-client";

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
    if (result.success) {
      setData(result.data);
      setError(null);
    } else setError(result.error.message);
  }, [page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tải lịch sử khi đổi trang hoặc có lượt mới
    void load();
  }, [load, version]);

  return (
    <section
      className="glass-card admin-card admin-section-gap"
      aria-labelledby="import-history"
    >
      <div className="admin-card-head">
        <h2 id="import-history">Các đợt import</h2>
      </div>
      {error && <ErrorState variant="inline" message={error} onRetry={load} />}
      {!data && !error && <p role="status">Đang tải lịch sử import...</p>}
      {data?.items.length === 0 && (
        <EmptyState className="admin-empty" title="Chưa có lượt import nào" />
      )}
      {data && data.items.length > 0 && (
        <div
          className="admin-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Bảng lịch sử import"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tệp</th>
                <th>Trạng thái</th>
                <th>Số dòng</th>
                <th>Tạo lúc</th>
                <th className="cell-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((job) => (
                <tr key={job.id}>
                  <td className="cell-name">{job.originalFilename}</td>
                  <td>
                    <span className="admin-badge">{job.status}</span>
                  </td>
                  <td>{job.totalRows}</td>
                  <td className="cell-sub">
                    {new Date(job.createdAt).toLocaleString("vi-VN")}
                  </td>
                  <td className="cell-right">
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      disabled={busy}
                      onClick={() => onOpen(job.id)}
                    >
                      Mở đợt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination
        className="admin-pagination"
        label="Phân trang lịch sử import"
        page={page}
        totalPages={data?.totalPages ?? 1}
        onChange={setPage}
      />
    </section>
  );
}

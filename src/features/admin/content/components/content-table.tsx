"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  type DataTableColumnMeta,
} from "@/components/ui/data-display/data-table";
import { Pagination } from "@/components/ui/data-display/pagination";
import { AdminFilterBar } from "../../shared/admin-filter-bar";
import { CreateContentModal } from "../drafts/editor/create-content-modal";
import {
  ADMIN_CODE_CLASS,
  ADMIN_NOTE_CLASS,
  ADMIN_SELECT_CLASS,
} from "../drafts/editor/draft-field";
import type {
  ContentFilterState,
  ContentItem,
  ContentStatusFilter,
  ContentType,
} from "../model/content.model";
import { ContentPreviewModal } from "./preview/content-preview-modal";
import { ContentStatusBadge } from "./content-status-badge";
import { SetBundleDialog } from "./set-bundle-dialog";

interface ContentTableProps {
  items: ContentItem[];
  totalCount: number;
  totalPages?: number;
  isLoading?: boolean;
  hasLoadError?: boolean;
  filters: ContentFilterState;
  onFilterChange: (filters: ContentFilterState) => void;
  onReload: () => void;
}

const TABS: { label: string; value: ContentType | "ALL" }[] = [
  { label: "Tất cả nội dung", value: "ALL" },
  { label: "Từ vựng", value: "WORD" },
  { label: "Bộ thẻ Flashcard", value: "DECK" },
  { label: "Chủ điểm ngữ pháp", value: "GRAMMAR_TOPIC" },
  { label: "Bài học ngữ pháp", value: "GRAMMAR_LESSON" },
  { label: "Câu hỏi", value: "QUESTION" },
  { label: "Nhóm câu hỏi", value: "QUESTION_GROUP" },
  { label: "Bộ đề luyện", value: "PRACTICE_SET" },
];

export function ContentTable({
  items,
  totalCount,
  totalPages = 1,
  isLoading = false,
  hasLoadError = false,
  filters,
  onFilterChange,
  onReload,
}: ContentTableProps) {
  const [previewItem, setPreviewItem] = useState<ContentItem | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [bundleItem, setBundleItem] = useState<ContentItem | null>(null);

  const columns = useMemo<ColumnDef<ContentItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "Mã / Tiêu đề",
        cell: ({ row }) => (
          <div>
            <div className="text-ink font-bold">{row.original.title}</div>
            <code className={ADMIN_CODE_CLASS}>{row.original.code}</code>
          </div>
        ),
      },
      {
        accessorKey: "module",
        header: "Phân hệ",
        cell: ({ row }) => (
          <span className="text-ink font-semibold">{row.original.module}</span>
        ),
      },
      {
        accessorKey: "level",
        header: "Cấp độ",
        cell: ({ row }) => (
          <Badge variant="neutral">{row.original.level || "Tất cả"}</Badge>
        ),
      },
      {
        accessorKey: "versionNo",
        header: "Phiên bản",
        cell: ({ row }) => <strong>v{row.original.versionNo}</strong>,
      },
      {
        accessorKey: "status",
        header: "Trạng thái",
        cell: ({ row }) => <ContentStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "author",
        header: "Biên soạn",
        cell: ({ row }) => (
          <span className="text-text-muted">{row.original.author}</span>
        ),
      },
      {
        id: "actions",
        header: "Thao tác",
        meta: {
          headerClassName: "text-right",
          cellClassName: "text-right whitespace-nowrap",
        } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="inline-flex flex-wrap justify-end gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPreviewItem(row.original)}
              title="Xem chi tiết & thẩm định"
            >
              <Eye size={13} aria-hidden="true" /> Thẩm định
            </Button>
            {row.original.type === "PRACTICE_SET" &&
              row.original.status !== "ARCHIVED" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setBundleItem(row.original)}
                >
                  Cả bộ
                </Button>
              )}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="Lọc theo loại nội dung"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((tab) => (
          <Button
            key={tab.value}
            variant={filters.contentType === tab.value ? "primary" : "ghost"}
            size="sm"
            aria-pressed={filters.contentType === tab.value}
            onClick={() =>
              onFilterChange({ ...filters, contentType: tab.value, page: 1 })
            }
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <AdminFilterBar
        search={filters.search}
        onSearchChange={(search) =>
          onFilterChange({ ...filters, search, page: 1 })
        }
        searchLabel="Tìm nội dung theo tiêu đề hoặc mã"
        placeholder="Tìm theo tiêu đề hoặc mã..."
      >
        <select
          className={`${ADMIN_SELECT_CLASS} sm:w-auto`}
          aria-label="Lọc theo trạng thái"
          value={filters.status}
          onChange={(e) =>
            onFilterChange({
              ...filters,
              status: e.target.value as ContentStatusFilter,
              page: 1,
            })
          }
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="DRAFT">Bản nháp</option>
          <option value="IN_REVIEW">Chờ thẩm định</option>
          <option value="REJECTED">Bị từ chối</option>
          <option value="APPROVED">Đã phê duyệt</option>
          <option value="PUBLISHED">Đã xuất bản</option>
          <option value="ARCHIVED">Đã lưu trữ</option>
        </select>
        <Button variant="lime" size="sm" onClick={() => setIsCreateOpen(true)}>
          <Plus size={14} aria-hidden="true" /> Soạn nội dung mới
        </Button>
      </AdminFilterBar>

      {isLoading && (
        <p className={ADMIN_NOTE_CLASS} role="status">
          Đang tải nội dung...
        </p>
      )}
      {!isLoading && !hasLoadError && items.length === 0 && (
        <EmptyState title="Không tìm thấy mục nội dung phù hợp" />
      )}
      {(items.length > 0 || filters.page > 1) && (
        <DataTable
          data={items}
          columns={columns}
          label="Bảng nội dung"
          getRowId={(row) => row.id}
          footer={
            <Pagination
              className="border-ink/8 text-text-muted flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-sm"
              label="Phân trang nội dung"
              page={filters.page}
              totalPages={totalPages}
              busy={isLoading}
              onChange={(page) => onFilterChange({ ...filters, page })}
              summary={
                <>
                  Hiển thị <strong>{items.length}</strong> /{" "}
                  <strong>{totalCount}</strong> mục nội dung
                </>
              }
            />
          }
        />
      )}

      {previewItem && (
        <ContentPreviewModal
          item={previewItem}
          onClose={() => setPreviewItem(null)}
          onReload={onReload}
        />
      )}
      {bundleItem && (
        <SetBundleDialog
          item={bundleItem}
          onClose={() => setBundleItem(null)}
          onReload={onReload}
        />
      )}
      {isCreateOpen && (
        <CreateContentModal
          onClose={() => setIsCreateOpen(false)}
          onCreated={onReload}
        />
      )}
    </div>
  );
}

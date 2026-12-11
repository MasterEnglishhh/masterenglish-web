"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface DataTableColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

export interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  label: string;
  getRowId?: (originalRow: TData, index: number) => string;
  footer?: ReactNode;
  className?: string;
}

export function DataTable<TData>({
  data,
  columns,
  label,
  getRowId,
  footer,
  className,
}: DataTableProps<TData>) {
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table API is intentionally consumed locally
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId,
  });

  return (
    <div
      className={cn(
        "mt-4 w-full overflow-hidden rounded-card-lg border border-[var(--glass-line)] bg-white/92 shadow-[var(--glass-shadow)]",
        className
      )}
    >
      {data.length > 0 && (
        <div
          className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo"
          tabIndex={0}
          role="region"
          aria-label={label}
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | DataTableColumnMeta
                      | undefined;
                    return (
                      <th
                        key={header.id}
                        className={cn(
                          "border-b border-ink/8 bg-lavender/40 px-5 py-3.5 text-xs font-extrabold tracking-wider whitespace-nowrap text-text-muted uppercase",
                          meta?.headerClassName
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row, rowIndex) => {
                const isLast = rowIndex === table.getRowModel().rows.length - 1;
                return (
                  <tr key={row.id} className="group hover:bg-lavender/22">
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as
                        | DataTableColumnMeta
                        | undefined;
                      return (
                        <td
                          key={cell.id}
                          className={cn(
                            "px-5 py-3.5 align-middle",
                            !isLast && "border-b border-ink/6",
                            meta?.cellClassName
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {footer}
    </div>
  );
}

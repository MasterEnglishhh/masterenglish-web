import type { ColumnDef } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "./data-table";

interface Row {
  id: string;
  name: string;
  score: number;
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Tên" },
  {
    accessorKey: "score",
    header: "Điểm",
    meta: { headerClassName: "text-right", cellClassName: "text-right" },
  },
];

describe("DataTable", () => {
  it("renders headers, rows via TanStack Table, keyboard-focusable region, and footer", () => {
    render(
      <DataTable
        label="Bảng điểm"
        data={[
          { id: "1", name: "An", score: 850 },
          { id: "2", name: "Bình", score: 910 },
        ]}
        columns={columns}
        getRowId={(r) => r.id}
        footer={<div>Tổng 2 dòng</div>}
      />
    );

    const region = screen.getByRole("region", { name: "Bảng điểm" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("Tên")).toBeInTheDocument();
    expect(screen.getByText("An")).toBeInTheDocument();
    expect(screen.getByText("910")).toBeInTheDocument();
    expect(screen.getByText("Tổng 2 dòng")).toBeInTheDocument();
  });
});

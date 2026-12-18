import assert from "node:assert/strict";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ImportJobRowView } from "../import.model";

vi.mock("../../media/media-preview", () => ({
  MediaPreview: ({
    id,
    mediaType,
    alt,
  }: {
    id: string;
    mediaType: string;
    alt?: string;
  }) => (
    <div data-media-id={id} data-media-type={mediaType}>
      {alt || id}
    </div>
  ),
}));

import { ImportRowsTable } from "./import-rows-table";

describe("ImportRowsTable", () => {
  it("hiển thị đầy đủ Ngữ pháp, Part 7 (RICH_TEXT + ảnh), đáp án đúng, phân tách lỗi vs cảnh báo và gọi onInspectItem", () => {
    const inspected: unknown[] = [];
    const rows: ImportJobRowView[] = [
      {
        rowNumber: 1,
        externalKey: "gram-01",
        status: "VALID",
        errors: null,
        preview: {
          category: "GRAMMAR",
          difficulty: "EASY",
          prompt: "If it _______ tomorrow, we will stay inside.",
          options: [
            { id: "o1", position: 1, body: "rains" },
            { id: "o2", position: 2, body: "rained" },
          ],
          answer_key: { correctOptionId: "o1" },
          explanation: "Điều kiện loại 1.",
        },
        publishIssues: [
          {
            field: "topic_ids",
            message: "Câu hỏi Ngữ pháp cần ít nhất 1 chủ điểm (topic_ids).",
            hint: "Mở 'Xem / Sửa bản nháp' để chọn chủ điểm.",
          },
        ],
      },
      {
        rowNumber: 2,
        externalKey: "p6-bad",
        status: "INVALID",
        errors: JSON.stringify([
          { field: "blank_key", message: "blank_key lệch nhau" },
        ]),
        publishIssues: [],
      },
      {
        rowNumber: 3,
        externalKey: "p7-01",
        status: "SUCCESS",
        errors: null,
        reviewItems: [
          {
            itemId: "item-grp-1",
            contentType: "QUESTION_GROUP",
            title: "Part 7 Notice + Chart",
            status: "DRAFT",
            data: {
              category: "TOEIC",
              part_number: 7,
              title: "Part 7 Notice + Chart",
              materials: [
                {
                  material_key: "doc1",
                  material_type: "RICH_TEXT",
                  body: {
                    document_kind: "NOTICE",
                    title: "Office Hours",
                    blocks: [
                      {
                        type: "paragraph",
                        inlines: [{ type: "text", text: "Open 8am." }],
                      },
                    ],
                  },
                },
                {
                  material_key: "graphic",
                  material_type: "IMAGE",
                  media_asset_id: "img-99",
                  body: { alt_text: "Sơ đồ văn phòng" },
                },
              ],
            },
          },
        ],
        publishIssues: [],
      },
    ];

    render(
      <ImportRowsTable
        rows={rows}
        onInspectItem={(item, row) =>
          inspected.push([item.itemId, row.rowNumber])
        }
      />
    );

    expect(
      screen.getByText("If it _______ tomorrow, we will stay inside.")
    ).toBeInTheDocument();
    expect(screen.getByText("Đáp án đúng")).toBeInTheDocument();
    expect(screen.getByText(/Điều kiện loại 1\./)).toBeInTheDocument();
    expect(
      screen.getByText(/Cảnh báo trước khi xuất bản\s*\(\s*1\s*\)/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Lỗi chặn tạo bản nháp\s*\(\s*1\s*\)/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Vị trí ô trống Part 6/)).toBeInTheDocument();
    expect(screen.getByText("Open 8am.")).toBeInTheDocument();
    expect(screen.getByText("Sơ đồ văn phòng")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Xem / Sửa bản nháp" }));
    assert.deepEqual(inspected, [["item-grp-1", 3]]);

    fireEvent.click(screen.getByRole("button", { name: /Cảnh báo xuất bản/ }));
    expect(screen.getByText("gram-01")).toBeInTheDocument();
    expect(screen.queryByText("p6-bad")).not.toBeInTheDocument();
  });
});

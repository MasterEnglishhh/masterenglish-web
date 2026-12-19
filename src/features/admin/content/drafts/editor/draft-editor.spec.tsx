import assert from "node:assert/strict";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, it, vi } from "vitest";
import { DraftEditor } from "./draft-editor";

let finishUpload!: () => void;

vi.mock("../../hooks/use-content-refs", () => ({
  useContentRefs: () => new Map(),
}));

vi.mock("../../../media/media-preview", () => ({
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

vi.mock("../../../media/media.api", () => ({
  fetchMediaAssets: async () => ({
    ok: true,
    data: {
      items: [],
      page: 0,
      size: 10,
      totalItems: 0,
      totalPages: 0,
      hasNext: false,
    },
  }),
  uploadMediaAsset: (file: File) =>
    new Promise((resolve) => {
      finishUpload = () =>
        resolve({
          ok: true,
          data: {
            id: "img-v2",
            mediaType: "IMAGE",
            originalFilename: file.name,
            status: "READY",
          },
        });
    }),
}));

describe("DraftEditor", () => {
  it("chờ ảnh thay thế sẵn sàng trước khi lưu nhóm đã có", async () => {
    let saved: Record<string, unknown> | null = null;
    const { container } = render(
      <DraftEditor
        type="QUESTION_GROUP"
        busy={false}
        data={{
          category: "TOEIC",
          part_number: 7,
          title: "Hóa đơn cũ",
          materials: [
            {
              material_key: "doc1",
              material_type: "IMAGE",
              visibility: "BEFORE_SUBMIT",
              position: 1,
              media_asset_id: "img-v1",
              body: {
                alt_text: "Hóa đơn v1",
                document_role: "READING_DOCUMENT",
                document_kind: "INVOICE",
              },
            },
          ],
        }}
        onSave={(data) => {
          saved = data;
        }}
        onCancel={() => {}}
      />
    );

    assert.match(container.textContent ?? "", /Tải tệp khác/);
    fireEvent.change(screen.getByDisplayValue("Hóa đơn cũ"), {
      target: { value: "Hóa đơn mới" },
    });

    const fileInput = container.querySelector('input[type="file"]');
    assert.ok(fileInput);
    fireEvent.change(fileInput, {
      target: {
        files: [new File(["img"], "invoice-v2.png", { type: "image/png" })],
      },
    });

    const saveBtn = screen.getByRole("button", {
      name: "Lưu cập nhật nháp",
    }) as HTMLButtonElement;
    assert.equal(saveBtn.disabled, true);
    fireEvent.click(saveBtn);
    assert.equal(saved, null);

    await act(async () => finishUpload());
    assert.equal(saveBtn.disabled, false);
    fireEvent.click(saveBtn);
    assert.ok(saved);
    const savedObj = saved as {
      title: string;
      materials: { media_asset_id: string; body: { document_role: string } }[];
    };
    assert.equal(savedObj.title, "Hóa đơn mới");
    assert.equal(savedObj.materials[0].media_asset_id, "img-v2");
    assert.equal(savedObj.materials[0].body.document_role, "READING_DOCUMENT");
  });

  it("fallback về JSON thô khi snapshot có phần ngoài form hỗ trợ", () => {
    let saved: Record<string, unknown> | null = null;
    const { container } = render(
      <DraftEditor
        type="GRAMMAR_LESSON"
        busy={false}
        data={{
          topic_id: "t1",
          slug: "lesson-1",
          title: "Table lesson",
          body: { blocks: [{ type: "table", rows: [["A"]] }] },
        }}
        onSave={(data) => {
          saved = data;
        }}
        onCancel={() => {}}
      />
    );

    assert.match(container.textContent ?? "", /chỉ sửa bằng JSON/);
    assert.equal(
      screen.queryByRole("button", { name: "Nâng cao: sửa JSON" }),
      null
    );
    fireEvent.click(screen.getByRole("button", { name: "Lưu cập nhật nháp" }));
    assert.ok(saved);
  });
});

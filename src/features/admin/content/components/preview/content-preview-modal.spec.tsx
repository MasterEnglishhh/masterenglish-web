import assert from "node:assert/strict";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, it, vi } from "vitest";
import { ContentPreviewModal } from "./content-preview-modal";

vi.mock("@/components/ui/overlays/dialog", () => ({
  Dialog: ({
    kickerAside,
    children,
  }: {
    kickerAside?: ReactNode;
    children: ReactNode;
  }) => (
    <div>
      {kickerAside}
      {children}
    </div>
  ),
}));

vi.mock("./content-data-preview", () => ({
  ContentDataPreview: () => null,
}));

vi.mock("../../drafts/editor/draft-editor", () => ({
  DraftEditor: () => <div>DRAFT_EDITOR</div>,
}));

vi.mock("../../pickers/source-select", () => ({
  SourceSelect: () => null,
}));

vi.mock("../../api/content.api", () => ({
  fetchContentItemDetail: async () => ({
    ok: true,
    data: {
      revisionId: "rev-1",
      versionNo: 1,
      version: 0,
      status: "APPROVED",
      sourceIds: [],
      changeSummary: "",
      data: { category: "GRAMMAR", topic_ids: [] },
    },
  }),
  fetchContentRevisions: async () => ({ ok: true, data: { items: [] } }),
  validateContentRevision: async () => ({
    ok: true,
    data: {
      valid: false,
      errors: [
        { field: "sources", message: "Thiếu nguồn trích dẫn." },
        { field: "topic_ids", message: "Thiếu chủ điểm ngữ pháp." },
      ],
    },
  }),
  updateDraftRevision: async () => ({ ok: true, data: {} }),
  createRevisionFromPublished: async () => ({ ok: true, data: {} }),
  unpublishContentItem: async () => ({ ok: true, data: { message: "ok" } }),
  approveContentRevision: async () => ({ ok: true, data: {} }),
  archiveContentItem: async () => ({ ok: true, data: {} }),
  publishContentRevision: async () => ({
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Thiếu chủ điểm và nguồn.",
      status: 400,
      retryable: false,
    },
  }),
  rejectContentRevision: async () => ({ ok: true, data: {} }),
  submitContentRevision: async () => ({ ok: true, data: {} }),
}));

describe("ContentPreviewModal", () => {
  it("hiển thị riêng Đã duyệt vs Chưa đủ điều kiện, cho Validate và sửa APPROVED", async () => {
    let closed = 0;
    const { container } = render(
      <ContentPreviewModal
        item={{
          id: "item-1",
          code: "ps-1",
          title: "Present Simple Q1",
          type: "QUESTION",
          module: "GRAMMAR",
          status: "APPROVED",
          versionNo: 1,
          latestRevisionId: "rev-1",
          summary: "",
          author: "Admin",
          updatedAt: "2026-12-06T00:00:00Z",
        }}
        onClose={() => {
          closed += 1;
        }}
        onReload={() => {}}
      />
    );

    await waitFor(() => {
      const text = container.textContent ?? "";
      assert.match(text, /Đã duyệt/);
      assert.match(text, /Chưa đủ điều kiện xuất bản/);
      assert.match(text, /Nguồn trích dẫn/);
      assert.match(text, /Chủ điểm ngữ pháp/);
    });

    const publishBtn = screen.getByRole("button", {
      name: "Xuất bản chính thức",
    });
    fireEvent.click(publishBtn);
    await waitFor(() => {
      assert.match(
        container.textContent ?? "",
        /Không thể xuất bản:\s*Thiếu chủ điểm và nguồn\./
      );
    });
    assert.equal(closed, 0);

    const editBtn = screen.getByRole("button", {
      name: "Sửa và gửi duyệt lại",
    });
    fireEvent.click(editBtn);
    await waitFor(() => {
      const editingText = container.textContent ?? "";
      assert.match(
        editingText,
        /Lưu thay đổi sẽ đưa phiên bản đã duyệt về Bản nháp/
      );
      assert.match(editingText, /DRAFT_EDITOR/);
    });
  });
});

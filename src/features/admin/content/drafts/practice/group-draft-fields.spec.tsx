import assert from "node:assert/strict";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, it, vi } from "vitest";
import {
  emptyChoice,
  emptyPart7Doc,
  type QuestionGroupDraft,
} from "../../model/content-payloads.model";
import { QuestionGroupDraftFields } from "./group-draft-fields";

let uploadHandler: (
  file: File
) => Promise<{ ok: boolean; data?: unknown; error?: { message: string } }>;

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
  uploadMediaAsset: (file: File) => uploadHandler(file),
}));

describe("QuestionGroupDraftFields", () => {
  beforeEach(() => {
    uploadHandler = async (file: File) => ({
      ok: true,
      data: {
        id: "asset-new-1",
        mediaType: "AUDIO",
        originalFilename: file.name,
        durationMs: 25000,
        status: "READY",
      },
    });
  });

  it("MediaPicker cho phép tải tệp mới ngay trong form và giữ nguyên field khác khi đổi media", async () => {
    function Wrapper() {
      const [draft, setDraft] = useState<QuestionGroupDraft>({
        partNumber: 3,
        difficulty: "MEDIUM",
        title: "P3 - Giữ nguyên tiêu đề",
        audio: null,
        image: null,
        imageAlt: "",
        transcriptText: "W-Am: Ticket please.",
        passageText: "",
        children: [emptyChoice(), emptyChoice(), emptyChoice()],
      });
      return (
        <QuestionGroupDraftFields
          value={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        />
      );
    }

    const { container } = render(<Wrapper />);
    assert.match(container.textContent ?? "", /Học liệu chung/);
    assert.match(container.textContent ?? "", /Tải tệp mới/);

    const fileInput = container.querySelector('input[type="file"]');
    assert.ok(fileInput);
    await act(async () => {
      fireEvent.change(fileInput, {
        target: {
          files: [new File(["audio"], "audio-new.mp3", { type: "audio/mpeg" })],
        },
      });
    });

    await waitFor(() => {
      assert.match(container.textContent ?? "", /audio-new\.mp3/);
    });
    assert.ok(screen.getByDisplayValue("P3 - Giữ nguyên tiêu đề"));
    assert.ok(screen.getByDisplayValue("W-Am: Ticket please."));

    fireEvent.click(
      screen.getByRole("button", { name: "Xem trước như học viên" })
    );
    assert.match(container.textContent ?? "", /sau khi nộp bài/);
  });

  it("Part 7 hỗ trợ thêm tài liệu và đổi chế độ Văn bản / Ảnh / Ảnh kèm văn bản", () => {
    function Part7Wrapper() {
      const [draft, setDraft] = useState<QuestionGroupDraft>({
        partNumber: 7,
        difficulty: "MEDIUM",
        title: "P7 Multi-doc",
        audio: null,
        image: null,
        imageAlt: "",
        transcriptText: "",
        passageText: "",
        children: [emptyChoice(), emptyChoice()],
      });
      return (
        <QuestionGroupDraftFields
          value={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        />
      );
    }

    const { container } = render(<Part7Wrapper />);
    assert.match(container.textContent ?? "", /Tài liệu\s+1/);
    const modeSelect = [...container.querySelectorAll("select")].find((s) =>
      s.textContent?.includes("Ảnh tài liệu")
    );
    assert.ok(modeSelect);
    fireEvent.change(modeSelect, { target: { value: "IMAGE" } });
    assert.match(container.textContent ?? "", /Ảnh tài liệu \*/);
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm tài liệu" }));
    assert.match(container.textContent ?? "", /Tài liệu\s+2/);
  });

  it("P1: upload ảnh Part 7 hoàn tất sau khi sửa văn bản, thêm/đổi thứ tự không ghi đè mất nội dung", async () => {
    let resolveUpload!: (res: { ok: boolean; data: unknown }) => void;
    const uploadCalls: string[] = [];
    uploadHandler = (file: File) =>
      new Promise((resolve) => {
        uploadCalls.push(file.name);
        resolveUpload = resolve;
      });

    let latestDraft!: QuestionGroupDraft;
    function P1Wrapper() {
      const [draft, setDraft] = useState<QuestionGroupDraft>({
        partNumber: 7,
        difficulty: "MEDIUM",
        title: "P7 Async Test",
        audio: null,
        image: null,
        imageAlt: "",
        transcriptText: "",
        passageText: "",
        documents: [
          { ...emptyPart7Doc(), mode: "IMAGE_TEXT", text: "Văn bản ban đầu" },
        ],
        children: [emptyChoice(), emptyChoice()],
      });
      latestDraft = draft;
      return (
        <QuestionGroupDraftFields
          value={draft}
          onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
        />
      );
    }

    const { container } = render(<P1Wrapper />);
    const fileInput = container.querySelector('input[type="file"]');
    assert.ok(fileInput);

    fireEvent.change(fileInput, {
      target: {
        files: [new File(["img"], "invoice-final.png", { type: "image/png" })],
      },
    });
    assert.deepEqual(uploadCalls, ["invoice-final.png"]);

    const textArea = screen.getByDisplayValue("Văn bản ban đầu");
    fireEvent.change(textArea, {
      target: { value: "Nội dung hóa đơn đã sửa" },
    });
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm tài liệu" }));
    const moveDownBtn = screen
      .getAllByRole("button", { name: "Xuống" })
      .find((btn) => !(btn as HTMLButtonElement).disabled);
    assert.ok(moveDownBtn);
    fireEvent.click(moveDownBtn);

    await act(async () => {
      resolveUpload({
        ok: true,
        data: {
          id: "img-uploaded-1",
          mediaType: "IMAGE",
          originalFilename: "invoice-final.png",
          status: "READY",
        },
      });
    });

    assert.equal(latestDraft.documents?.length, 2);
    assert.equal(latestDraft.documents?.[1].text, "Nội dung hóa đơn đã sửa");
    assert.equal(latestDraft.documents?.[1].image?.id, "img-uploaded-1");
    assert.equal(latestDraft.documents?.[0].image, null);

    const fileInputDoc2 = container.querySelector('input[type="file"]');
    assert.ok(fileInputDoc2);
    fireEvent.change(fileInputDoc2, {
      target: {
        files: [new File(["tmp"], "temp-deleted.png", { type: "image/png" })],
      },
    });
    const delBtn = screen
      .getAllByRole("button", { name: "Xóa tài liệu" })
      .find((btn) => !(btn as HTMLButtonElement).disabled);
    assert.ok(delBtn);
    fireEvent.click(delBtn);

    await act(async () => {
      resolveUpload({
        ok: true,
        data: {
          id: "img-deleted",
          mediaType: "IMAGE",
          originalFilename: "temp-deleted.png",
          status: "READY",
        },
      });
    });

    assert.equal(latestDraft.documents?.length, 1);
    assert.equal(latestDraft.documents?.[0].text, "Nội dung hóa đơn đã sửa");
  });
});

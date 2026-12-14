import assert from "node:assert/strict";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, it, vi } from "vitest";
import type { ContentRef } from "../../api/content-lookup.api";
import { collectRefIds, ContentDataPreview } from "./content-data-preview";

let mockRefs = new Map<string, ContentRef>();
const askedIds: string[][] = [];

vi.mock("../../hooks/use-content-refs", () => ({
  useContentRefs: (ids: string[]) => {
    askedIds.push(ids);
    return mockRefs;
  },
}));

vi.mock("@/hooks/use-media-ticket", () => ({
  useMediaTicket: (mediaUrl: string) => ({
    url: mediaUrl,
    loading: false,
    failed: false,
  }),
}));

describe("ContentDataPreview", () => {
  beforeEach(() => {
    mockRefs = new Map();
    askedIds.length = 0;
  });

  it("bản đọc câu hỏi hiện đề, phương án và đánh dấu đúng đáp án", () => {
    const data = {
      prompt: "She ___ to work.",
      options: [
        { id: "a", position: 1, body: "go" },
        { id: "b", position: 2, body: "goes" },
      ],
      answer_key: { correctOptionId: "b" },
      explanation: null,
      truong_la: "vẫn hiện",
    };

    const { container } = render(<ContentDataPreview data={data} />);
    const items = [...container.querySelectorAll("li")];
    assert.equal(items.length, 2);
    const marks = container.querySelectorAll('[data-correct="true"]');
    assert.equal(marks.length, 1);
    assert.match(items[1].textContent ?? "", /goes/);
    assert.equal(items[1].querySelectorAll('[data-correct="true"]').length, 1);
    const labels = [...container.querySelectorAll("dt")].map(
      (dt) => dt.textContent
    );
    assert.ok(labels.includes("Câu hỏi") && labels.includes("truong_la"));
    assert.ok(!labels.includes("Giải thích") && !labels.includes("answer_key"));
  });

  it("bản đọc hiện tên mục liên kết thay cho mã, và phát được audio học liệu", () => {
    mockRefs = new Map([
      [
        "s1",
        {
          id: "s1",
          kind: "SENSE",
          type: "WORD_SENSE",
          title: "keep — giữ",
          status: "PUBLISHED",
        },
      ],
      [
        "q1",
        {
          id: "q1",
          kind: "ITEM",
          type: "QUESTION",
          title: "Part 5 · She ___.",
          status: "DRAFT",
        },
      ],
    ]);
    const data = {
      members: [{ word_sense_id: "s1" }],
      items: [{ position: 1, question_id: "q1" }],
      topic_ids: ["t1"],
      materials: [{ material_type: "AUDIO", media_asset_id: "m1" }],
    };
    assert.deepEqual(collectRefIds(data), ["s1", "q1", "t1"]);

    const { container } = render(<ContentDataPreview data={data} />);
    const text = container.textContent ?? "";
    assert.match(text, /keep — giữ/);
    assert.match(text, /Part 5 · She ___\./);
    assert.match(text, /bản nháp/);
    assert.match(text, /t1/);
    const audio = container.querySelector("audio");
    assert.ok(audio);
    assert.equal(
      audio.getAttribute("src"),
      "/api/v1/admin/media/assets/m1/content"
    );
  });

  it("QUESTION_GROUP hiện khối học liệu chung lên đầu và bật được xem trước học viên", () => {
    const data = {
      category: "TOEIC",
      part_number: 3,
      title: "P3 - Airport desk",
      materials: [
        { material_key: "audio", material_type: "AUDIO", media_asset_id: "m1" },
        {
          material_key: "transcript",
          material_type: "TRANSCRIPT",
          body: {
            segments: [{ type: "speech", speaker: "W-Am", text: "Gate B4?" }],
          },
        },
      ],
      children: [],
    };
    const { container } = render(<ContentDataPreview data={data} />);
    assert.equal(container.querySelectorAll("audio").length, 1);
    const text = container.textContent ?? "";
    assert.match(text, /Học liệu chung/);
    assert.match(text, /Gate B4\?/);
    const toggleBtn = screen.getByRole("button", {
      name: "Xem trước như học viên",
    });
    fireEvent.click(toggleBtn);
    assert.ok(screen.getByRole("button", { name: "Xem chi tiết bảng" }));
  });
});

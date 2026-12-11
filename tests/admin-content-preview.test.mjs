import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { loadModule } from "./helpers/load-module.mjs";

test("bản đọc câu hỏi hiện đề, phương án và đánh dấu đúng đáp án", async () => {
  const { ContentDataPreview } = loadModule("src/features/admin/components/content/content-data-preview.tsx");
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
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(ContentDataPreview, { data }));
  });
  const items = renderer.root.findAllByType("li").map((li) => JSON.stringify(li.findAllByType("dd").map((dd) => dd.children)));
  assert.equal(items.length, 2);
  const marks = renderer.root.findAllByProps({ className: "admin-preview-correct" });
  assert.equal(marks.length, 1);
  assert.match(items[1], /goes/);
  assert.equal(renderer.root.findAllByType("li")[1].findAllByProps({ className: "admin-preview-correct" }).length, 1);
  const labels = renderer.root.findAllByType("dt").map((dt) => dt.children.join(""));
  assert.ok(labels.includes("Câu hỏi") && labels.includes("truong_la"));
  assert.ok(!labels.includes("Giải thích") && !labels.includes("answer_key"));
  await act(async () => renderer.unmount());
});

test("bản đọc hiện tên mục liên kết thay cho mã, và phát được audio học liệu", async () => {
  const refs = new Map([
    ["s1", { id: "s1", kind: "SENSE", type: "WORD_SENSE", title: "keep — giữ", status: "PUBLISHED" }],
    ["q1", { id: "q1", kind: "ITEM", type: "QUESTION", title: "Part 5 · She ___.", status: "DRAFT" }],
  ]);
  const asked = [];
  const { ContentDataPreview, collectRefIds } = loadModule(
    "src/features/admin/components/content/content-data-preview.tsx",
    {
      "../../hooks/use-content-refs": { useContentRefs: (ids) => (asked.push(ids), refs) },
      "@/hooks/use-media-ticket": {
        useMediaTicket: (mediaUrl) => ({ url: mediaUrl, loading: false, failed: false }),
      },
    }
  );
  const data = {
    members: [{ word_sense_id: "s1" }],
    items: [{ position: 1, question_id: "q1" }],
    topic_ids: ["t1"],
    materials: [{ material_type: "AUDIO", media_asset_id: "m1" }],
  };
  assert.deepEqual(collectRefIds(data), ["s1", "q1", "t1"]);
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(ContentDataPreview, { data }));
  });
  const text = JSON.stringify(renderer.toJSON());
  assert.match(text, /keep — giữ/);
  assert.match(text, /Part 5 · She ___\./);
  assert.match(text, /bản nháp/);
  // Id chưa tra được vẫn hiện nguyên mã.
  assert.match(text, /"t1"/);
  const audio = renderer.root.findByType("audio");
  assert.equal(audio.props.src, "/api/v1/admin/media/assets/m1/content");
  await act(async () => renderer.unmount());
});

test("QUESTION_GROUP hiện khối học liệu chung lên đầu và bật được xem trước học viên", async () => {
  const { ContentDataPreview } = loadModule(
    "src/features/admin/components/content/content-data-preview.tsx",
    {
      "../../hooks/use-content-refs": { useContentRefs: () => new Map() },
      "@/hooks/use-media-ticket": {
        useMediaTicket: (mediaUrl) => ({ url: mediaUrl, loading: false, failed: false }),
      },
    }
  );
  const data = {
    category: "TOEIC",
    part_number: 3,
    title: "P3 - Airport desk",
    materials: [
      { material_key: "audio", material_type: "AUDIO", media_asset_id: "m1" },
      {
        material_key: "transcript",
        material_type: "TRANSCRIPT",
        body: { segments: [{ type: "speech", speaker: "W-Am", text: "Gate B4?" }] },
      },
    ],
    children: [],
  };
  let renderer;
  await act(async () => {
    renderer = create(React.createElement(ContentDataPreview, { data }));
  });
  assert.equal(renderer.root.findAllByType("audio").length, 1);
  const text = JSON.stringify(renderer.toJSON());
  assert.match(text, /Học liệu chung/);
  assert.match(text, /Gate B4\?/);
  const toggleBtn = renderer.root
    .findAllByType("button")
    .find((b) => JSON.stringify(b.children).includes("Xem trước như học viên"));
  assert.ok(toggleBtn);
  await act(async () => toggleBtn.props.onClick());
  assert.match(JSON.stringify(renderer.toJSON()), /Xem chi tiết bảng/);
  await act(async () => renderer.unmount());
});

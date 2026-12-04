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

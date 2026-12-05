import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import React from "react";
import { act, create } from "react-test-renderer";
import ts from "typescript";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const require = createRequire(import.meta.url);

function loadModule(file, mocks = {}) {
  const cache = new Map();
  function load(filename) {
    const absolute = path.resolve(filename);
    if (cache.has(absolute)) return cache.get(absolute).exports;
    const mod = { exports: {} };
    cache.set(absolute, mod);
    const compiled = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;

    const localRequire = (specifier) => {
      if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
      if (!specifier.startsWith(".") && !specifier.startsWith("@/")) {
        return require(specifier);
      }
      const target = specifier.startsWith("@/")
        ? path.resolve("src", specifier.slice(2))
        : path.resolve(path.dirname(absolute), specifier);
      const resolved = [
        target,
        `${target}.ts`,
        `${target}.tsx`,
        path.join(target, "index.ts"),
        path.join(target, "index.tsx"),
      ].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
      assert.ok(resolved, `Missing module: ${target}`);
      return load(resolved);
    };

    new Function("require", "module", "exports", compiled)(localRequire, mod, mod.exports);
    return mod.exports;
  }
  return load(file);
}

const collectText = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  return collectText(node.children);
};

async function render(t, element) {
  let renderer;
  await act(async () => {
    renderer = create(element);
  });
  t.after(() => act(async () => renderer.unmount()));
  return renderer;
}

const mocks = {
  "./content/media-preview": {
    MediaPreview: ({ id, mediaType, alt }) =>
      React.createElement("div", { "data-media-id": id, "data-media-type": mediaType }, alt || id),
  },
  "./media-preview": {
    MediaPreview: ({ id, mediaType, alt }) =>
      React.createElement("div", { "data-media-id": id, "data-media-type": mediaType }, alt || id),
  },
};

test("ImportRowsTable hiển thị đầy đủ Ngữ pháp, Part 7 (RICH_TEXT + ảnh), đáp án đúng, phân tách lỗi vs cảnh báo và gọi onInspectItem", async (t) => {
  const { ImportRowsTable } = loadModule("src/features/admin/components/import-rows-table.tsx", mocks);
  const inspected = [];
  const rows = [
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
      errors: JSON.stringify([{ field: "blank_key", message: "blank_key lệch nhau" }]),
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
                  blocks: [{ type: "paragraph", inlines: [{ type: "text", text: "Open 8am." }] }],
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

  const renderer = await render(
    t,
    React.createElement(ImportRowsTable, {
      rows,
      onInspectItem: (item, row) => inspected.push([item.itemId, row.rowNumber]),
    }),
  );

  const output = collectText(renderer.toJSON());
  assert.match(output, /If it _______ tomorrow, we will stay inside\./);
  assert.match(output, /Đáp án đúng/);
  assert.match(output, /Điều kiện loại 1\./);
  assert.match(output, /Cảnh báo trước khi xuất bản\s*\(\s*1\s*\)/);
  assert.match(output, /Lỗi chặn tạo bản nháp\s*\(\s*1\s*\)/);
  assert.match(output, /Vị trí ô trống Part 6/);
  assert.match(output, /Open 8am\./);
  assert.match(output, /Sơ đồ văn phòng/);

  const inspectBtn = renderer.root.findAllByType("button").find((b) => collectText(b.children).includes("Xem / Sửa bản nháp"));
  assert.ok(inspectBtn);
  await act(async () => inspectBtn.props.onClick());
  assert.deepEqual(inspected, [["item-grp-1", 3]]);

  const warningFilter = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Cảnh báo xuất bản"));
  await act(async () => warningFilter.props.onClick());
  const filteredText = collectText(renderer.toJSON());
  assert.match(filteredText, /gram-01/);
  assert.doesNotMatch(filteredText, /p6-bad/);
});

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
  "../media/media-preview": {
    MediaPreview: ({ id, mediaType, alt }) =>
      React.createElement("div", { "data-media-id": id, "data-media-type": mediaType }, alt || id),
  },
  "../../media/media-preview": {
    MediaPreview: ({ id, mediaType, alt }) =>
      React.createElement("div", { "data-media-id": id, "data-media-type": mediaType }, alt || id),
  },
};

test("ContentPreviewModal hiển thị riêng Đã duyệt vs Chưa đủ điều kiện, cho Validate và sửa APPROVED", async (t) => {
  const adminContentMock = {
    fetchContentItemDetail: async () => ({
      success: true,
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
    fetchContentRevisions: async () => ({
      success: true,
      data: { items: [] },
    }),
    validateContentRevision: async () => ({
      success: true,
      data: {
        valid: false,
        errors: [
          { field: "sources", message: "Thiếu nguồn trích dẫn." },
          { field: "topic_ids", message: "Thiếu chủ điểm ngữ pháp." },
        ],
      },
    }),
    updateDraftRevision: async () => ({ success: true, data: {} }),
    createRevisionFromPublished: async () => ({ success: true, data: {} }),
    unpublishContentItem: async () => ({ success: true, data: { message: "ok" } }),
  };
  const { ContentPreviewModal } = loadModule(
    "src/features/admin/components/content/content-preview-modal.tsx",
    {
      "@/components/ui/dialog": {
        Dialog: ({ kickerAside, children }) =>
          React.createElement("div", null, kickerAside, children),
      },
      "./content-data-preview": { ContentDataPreview: () => null },
      "./draft-editor": { DraftEditor: () => React.createElement("div", null, "DRAFT_EDITOR") },
      "./source-select": { SourceSelect: () => null },
      "../lib/admin-content-client": adminContentMock,
      "../../lib/admin-content-client": adminContentMock,
      "../lib/admin-client": {
        approveContentRevision: async () => ({ success: true, data: {} }),
        archiveContentItem: async () => ({ success: true, data: {} }),
        publishContentRevision: async () => ({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Thiếu chủ điểm và nguồn.", status: 400 },
        }),
        rejectContentRevision: async () => ({ success: true, data: {} }),
        submitContentRevision: async () => ({ success: true, data: {} }),
      },
    }
  );

  let closed = 0;
  const renderer = await render(
    t,
    React.createElement(ContentPreviewModal, {
      item: {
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
      },
      onClose: () => {
        closed += 1;
      },
      onReload: () => {},
    })
  );

  const text = collectText(renderer.toJSON());
  assert.match(text, /Đã duyệt/);
  assert.match(text, /Chưa đủ điều kiện xuất bản/);
  assert.match(text, /Nguồn trích dẫn/);
  assert.match(text, /Chủ điểm ngữ pháp/);

  const publishBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Xuất bản chính thức"));
  assert.ok(publishBtn);
  await act(async () => publishBtn.props.onClick());
  assert.equal(closed, 0);
  assert.match(collectText(renderer.toJSON()), /Không thể xuất bản:\s*Thiếu chủ điểm và nguồn\./);

  const editBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Sửa và gửi duyệt lại"));
  assert.ok(editBtn);
  await act(async () => editBtn.props.onClick());
  const editingText = collectText(renderer.toJSON());
  assert.match(editingText, /Lưu thay đổi sẽ đưa phiên bản đã duyệt về Bản nháp/);
  assert.match(editingText, /DRAFT_EDITOR/);
});

test("MediaPicker cho phép tải tệp mới ngay trong form và giữ nguyên field khác khi đổi media", async (t) => {
  const { QuestionGroupDraftFields } = loadModule(
    "src/features/admin/components/content/group-draft-fields.tsx",
    {
      ...mocks,
      "../../media/media.api": {
        fetchMediaAssets: async () => ({
          ok: true,
          data: { items: [], page: 0, size: 10, totalItems: 0, totalPages: 0, hasNext: false },
        }),
        uploadMediaAsset: async (file) => ({
          ok: true,
          data: {
            id: "asset-new-1",
            mediaType: "AUDIO",
            originalFilename: file.name,
            durationMs: 25000,
            status: "READY",
          },
        }),
      },
    }
  );
  const { emptyChoice } = loadModule("src/features/admin/lib/content-payloads.ts");

  function Wrapper() {
    const [draft, setDraft] = React.useState({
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
    return React.createElement(QuestionGroupDraftFields, {
      value: draft,
      onChange: (patch) => setDraft((prev) => ({ ...prev, ...patch })),
    });
  }

  const renderer = await render(t, React.createElement(Wrapper));
  const initialText = collectText(renderer.toJSON());
  assert.match(initialText, /Học liệu chung/);
  assert.match(initialText, /Tải tệp mới/);

  const fileInput = renderer.root.findAllByType("input").find((i) => i.props.type === "file");
  assert.ok(fileInput);
  await act(async () => {
    await fileInput.props.onChange({
      target: { files: [{ name: "audio-new.mp3", type: "audio/mpeg", size: 1024 }] },
    });
  });

  const updatedText = collectText(renderer.toJSON());
  assert.match(updatedText, /audio-new\.mp3/);
  const titleInput = renderer.root
    .findAllByType("input")
    .find((i) => i.props.value === "P3 - Giữ nguyên tiêu đề");
  assert.ok(titleInput, "Tiêu đề nhóm phải được giữ nguyên sau khi upload audio");
  const transcriptArea = renderer.root
    .findAllByType("textarea")
    .find((ta) => ta.props.value === "W-Am: Ticket please.");
  assert.ok(transcriptArea, "Transcript phải được giữ nguyên sau khi upload audio");

  const previewBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Xem trước như học viên"));
  assert.ok(previewBtn);
  await act(async () => previewBtn.props.onClick());
  assert.match(collectText(renderer.toJSON()), /sau khi nộp bài/);
});

test("QuestionGroupDraftFields Part 7 hỗ trợ thêm tài liệu và đổi chế độ Văn bản / Ảnh / Ảnh kèm văn bản", async (t) => {
  const { QuestionGroupDraftFields } = loadModule(
    "src/features/admin/components/content/group-draft-fields.tsx",
    {
      ...mocks,
      "../../media/media.api": {
        fetchMediaAssets: async () => ({
          ok: true,
          data: { items: [], page: 0, size: 10, totalItems: 0, totalPages: 0, hasNext: false },
        }),
        uploadMediaAsset: async () => ({ ok: false, error: { message: "err" } }),
      },
    }
  );
  const { emptyChoice } = loadModule("src/features/admin/lib/content-payloads.ts");

  function Part7Wrapper() {
    const [draft, setDraft] = React.useState({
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
    return React.createElement(QuestionGroupDraftFields, {
      value: draft,
      onChange: (patch) => setDraft((prev) => ({ ...prev, ...patch })),
    });
  }

  const renderer = await render(t, React.createElement(Part7Wrapper));
  assert.match(collectText(renderer.toJSON()), /Tài liệu\s+1/);
  const modeSelect = renderer.root
    .findAllByType("select")
    .find((s) => collectText(s.children).includes("Ảnh tài liệu"));
  assert.ok(modeSelect);
  await act(async () => {
    modeSelect.props.onChange({ target: { value: "IMAGE" } });
  });
  assert.match(collectText(renderer.toJSON()), /Ảnh tài liệu \*/);
  const addBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("+ Thêm tài liệu"));
  assert.ok(addBtn);
  await act(async () => addBtn.props.onClick());
  assert.match(collectText(renderer.toJSON()), /Tài liệu\s+2/);
});

test("P1: upload ảnh Part 7 hoàn tất sau khi sửa văn bản, thêm/đổi thứ tự không ghi đè mất nội dung", async (t) => {
  let resolveUpload;
  const uploadCalls = [];
  const { QuestionGroupDraftFields } = loadModule(
    "src/features/admin/components/content/group-draft-fields.tsx",
    {
      ...mocks,
      "../../media/media.api": {
        fetchMediaAssets: async () => ({
          ok: true,
          data: { items: [], page: 0, size: 10, totalItems: 0, totalPages: 0, hasNext: false },
        }),
        uploadMediaAsset: (file) =>
          new Promise((resolve) => {
            uploadCalls.push(file.name);
            resolveUpload = resolve;
          }),
      },
    }
  );
  const { emptyChoice, emptyPart7Doc } = loadModule("src/features/admin/lib/content-payloads.ts");

  let latestDraft;
  function P1Wrapper() {
    const [draft, setDraft] = React.useState({
      partNumber: 7,
      difficulty: "MEDIUM",
      title: "P7 Async Test",
      audio: null,
      image: null,
      imageAlt: "",
      transcriptText: "",
      passageText: "",
      documents: [{ ...emptyPart7Doc(), mode: "IMAGE_TEXT", text: "Văn bản ban đầu" }],
      children: [emptyChoice(), emptyChoice()],
    });
    latestDraft = draft;
    return React.createElement(QuestionGroupDraftFields, {
      value: draft,
      onChange: (patch) => setDraft((prev) => ({ ...prev, ...patch })),
    });
  }

  const renderer = await render(t, React.createElement(P1Wrapper));
  const fileInput = renderer.root.findAllByType("input").find((i) => i.props.type === "file");
  assert.ok(fileInput);

  // 1. Bắt đầu upload ảnh khi Doc 1 đang ở vị trí 0
  await act(async () => {
    void fileInput.props.onChange({
      target: { files: [{ name: "invoice-final.png", type: "image/png", size: 2048 }] },
    });
  });
  assert.deepEqual(uploadCalls, ["invoice-final.png"]);

  // 2. Trong lúc upload chưa xong: sửa văn bản Doc 1, thêm Doc 2 và chuyển Doc 1 xuống vị trí 1
  const textArea = renderer.root
    .findAllByType("textarea")
    .find((ta) => ta.props.value === "Văn bản ban đầu");
  assert.ok(textArea);
  await act(async () => {
    textArea.props.onChange({ target: { value: "Nội dung hóa đơn đã sửa" } });
  });
  const addBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("+ Thêm tài liệu"));
  await act(async () => addBtn.props.onClick());
  const moveDownBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).trim() === "Xuống" && !b.props.disabled);
  await act(async () => moveDownBtn.props.onClick());

  // 3. Cho upload hoàn tất: Doc 1 ở vị trí 1 phải nhận đúng ảnh mà vẫn giữ văn bản vừa sửa
  await act(async () => {
    resolveUpload({
      ok: true,
      data: { id: "img-uploaded-1", mediaType: "IMAGE", originalFilename: "invoice-final.png", status: "READY" },
    });
  });

  assert.equal(latestDraft.documents.length, 2);
  assert.equal(latestDraft.documents[1].text, "Nội dung hóa đơn đã sửa");
  assert.equal(latestDraft.documents[1].image?.id, "img-uploaded-1");
  assert.equal(latestDraft.documents[0].image, null);

  // 4. Bắt đầu upload trên Doc 2 rồi xóa luôn Doc 2 trước khi upload xong -> không tự hồi sinh
  const fileInputDoc2 = renderer.root.findAllByType("input").find((i) => i.props.type === "file");
  await act(async () => {
    void fileInputDoc2.props.onChange({
      target: { files: [{ name: "temp-deleted.png", type: "image/png", size: 1024 }] },
    });
  });
  const delBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Xóa tài liệu") && !b.props.disabled);
  await act(async () => delBtn.props.onClick());
  await act(async () => {
    resolveUpload({
      ok: true,
      data: { id: "img-deleted", mediaType: "IMAGE", originalFilename: "temp-deleted.png", status: "READY" },
    });
  });
  assert.equal(latestDraft.documents.length, 1);
  assert.equal(latestDraft.documents[0].text, "Nội dung hóa đơn đã sửa");
});

test("DraftEditor chờ ảnh thay thế sẵn sàng trước khi lưu nhóm đã có", async (t) => {
  let finishUpload;
  const { DraftEditor } = loadModule(
    "src/features/admin/components/content/draft-editor.tsx",
    {
      ...mocks,
      "../../hooks/use-content-refs": { useContentRefs: () => new Map() },
      "../../media/media.api": {
        fetchMediaAssets: async () => ({
          ok: true,
          data: { items: [], page: 0, size: 10, totalItems: 0, totalPages: 0, hasNext: false },
        }),
        uploadMediaAsset: (file) =>
          new Promise((resolve) => {
            finishUpload = () => resolve({
              ok: true,
              data: { id: "img-v2", mediaType: "IMAGE", originalFilename: file.name, status: "READY" },
            });
          }),
      },
    }
  );
  let saved = null;
  const renderer = await render(
    t,
    React.createElement(DraftEditor, {
      type: "QUESTION_GROUP",
      busy: false,
      data: {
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
            body: { alt_text: "Hóa đơn v1", document_role: "READING_DOCUMENT", document_kind: "INVOICE" },
          },
        ],
      },
      onSave: (data) => {
        saved = data;
      },
      onCancel: () => {},
    })
  );

  assert.match(collectText(renderer.toJSON()), /Tải tệp khác/);
  const titleInput = renderer.root.findAllByType("input").find((i) => i.props.value === "Hóa đơn cũ");
  await act(async () => titleInput.props.onChange({ target: { value: "Hóa đơn mới" } }));

  const fileInput = renderer.root.findAllByType("input").find((i) => i.props.type === "file");
  await act(async () => {
    await fileInput.props.onChange({
      target: { files: [{ name: "invoice-v2.png", type: "image/png", size: 2048 }] },
    });
  });

  const saveBtn = renderer.root
    .findAllByType("button")
    .find((b) => collectText(b.children).includes("Lưu cập nhật nháp"));
  assert.equal(saveBtn.props.disabled, true);
  await act(async () => saveBtn.props.onClick());
  assert.equal(saved, null);
  await act(async () => finishUpload());
  assert.equal(saveBtn.props.disabled, false);
  await act(async () => saveBtn.props.onClick());
  assert.ok(saved);
  assert.equal(saved.title, "Hóa đơn mới");
  assert.equal(saved.materials[0].media_asset_id, "img-v2");
  assert.equal(saved.materials[0].body.document_role, "READING_DOCUMENT");
});

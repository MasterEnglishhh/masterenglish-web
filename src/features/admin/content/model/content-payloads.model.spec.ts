import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  buildGroupData,
  buildQuestionData,
  buildSetItems,
  countByPart,
  emptyChoice,
  emptyPart7Doc,
  groupError,
  moveItem,
  questionError,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "./content-payloads.model";

const audio = { id: "a1", filename: "a.mp3", durationMs: 2500 };
const choice = {
  ...emptyChoice(),
  prompt: "Q?",
  options: ["a", "b", "c", "d"],
  correctIndex: 1,
  explanation: "Vì b.",
};
const question: QuestionDraft = {
  ...choice,
  category: "TOEIC",
  partNumber: "2",
  difficulty: "MEDIUM",
  topicId: "",
  speaker: "W-Br",
  spokenText: "When is it?",
  audio,
  image: null,
  imageAlt: "",
};

describe("content-payloads.model", () => {
  it("Part 2 không có prompt, ba lựa chọn có người nói và transcript câu hỏi", () => {
    assert.equal(questionError(question), null);
    const data = buildQuestionData(question);
    assert.equal("prompt" in data, false);
    assert.equal((data.options as unknown[]).length, 3);
    assert.equal((data.options as { speaker?: string }[])[0].speaker, "W-Br");
    assert.equal(
      (data.answer_key as { correctOptionId: string }).correctOptionId,
      (data.options as { id: string }[])[1].id
    );
    assert.deepEqual(data.prompt_transcript, {
      speaker: "W-Br",
      text: "When is it?",
    });
    assert.equal(
      (data.materials as { body: { duration_seconds: number } }[])[0].body
        .duration_seconds,
      3
    );
    assert.match(questionError({ ...question, partNumber: "1" }) ?? "", /ảnh/);
    assert.match(questionError({ ...question, partNumber: "7" }) ?? "", /nhóm/);
  });

  it("nhóm Part 6 đổi {{blank:..}} thành ô trống và gắn blank_key cho câu con", () => {
    const group: QuestionGroupDraft = {
      partNumber: 6,
      difficulty: "MEDIUM",
      title: "Memo",
      audio: null,
      image: null,
      imageAlt: "",
      transcriptText: "",
      passageText:
        "A {{blank:b1}} B {{blank:b2}}\n\n{{blank:b3}} C {{blank:b4}}",
      children: Array.from({ length: 4 }, () => ({ ...choice, prompt: "" })),
    };
    assert.equal(groupError(group), null);
    const data = buildGroupData(group);
    const firstBlock = (
      data.materials as {
        body: { blocks: { inlines: { type: string }[] }[] };
      }[]
    )[0].body.blocks[0];
    assert.deepEqual(
      firstBlock.inlines.map((i) => i.type),
      ["text", "blank", "text", "blank"]
    );
    assert.deepEqual(
      (data.children as { blank_key?: string }[]).map((c) => c.blank_key),
      ["b1", "b2", "b3", "b4"]
    );
    assert.equal(
      "prompt" in (data.children as Record<string, unknown>[])[0],
      false
    );
    assert.match(
      groupError({ ...group, passageText: "không có ô trống" }) ?? "",
      /ô trống/
    );
  });

  it("nhóm Part 3 cần transcript đúng dạng người nói", () => {
    const group: QuestionGroupDraft = {
      partNumber: 3,
      difficulty: "MEDIUM",
      title: "Talk",
      audio,
      image: null,
      imageAlt: "",
      transcriptText: "W-Am: Hello.\nM-Cn: Hi: there.",
      passageText: "",
      children: [choice, choice, choice],
    };
    assert.equal(groupError(group), null);
    const mats = buildGroupData(group).materials as {
      body: { segments: { speaker: string; text: string }[] };
    }[];
    assert.deepEqual(
      mats[mats.length - 1].body.segments.map((s) => [s.speaker, s.text]),
      [
        ["W-Am", "Hello."],
        ["M-Cn", "Hi: there."],
      ]
    );
    assert.match(
      groupError({ ...group, transcriptText: "Hello" }) ?? "",
      /transcript/
    );
  });

  it("bộ đề gửi đúng question_id hoặc group_id, đếm theo Part và đổi thứ tự", () => {
    const items = [
      { id: "q", title: "Part 5 · Q", isGroup: false },
      { id: "g", title: "Part 7 · G", isGroup: true },
    ];
    assert.deepEqual(buildSetItems(items), [
      { position: 1, question_id: "q" },
      { position: 2, group_id: "g" },
    ]);
    assert.deepEqual(countByPart(items), [
      ["Part 5", 1],
      ["Part 7", 1],
    ]);
    assert.deepEqual(
      moveItem(items, 1, -1).map((i) => i.id),
      ["g", "q"]
    );
    assert.equal(moveItem(items, 0, -1), items);
  });

  it("nhóm Part 7 hỗ trợ 1-3 văn bản và đính kèm ảnh tùy chọn kèm mô tả", () => {
    const image = { id: "img-1", filename: "chart.png", durationMs: null };
    const group: QuestionGroupDraft = {
      partNumber: 7,
      difficulty: "MEDIUM",
      title: "Memo + Schedule",
      audio: null,
      image,
      imageAlt: "Lịch trình hội thảo",
      transcriptText: "",
      passageText: "Đoạn 1\n\n---\n\nĐoạn 2",
      children: [choice, choice],
    };
    assert.equal(groupError(group), null);
    assert.match(groupError({ ...group, imageAlt: "   " }) ?? "", /mô tả ảnh/);
    const data = buildGroupData(group);
    const mats = data.materials as {
      material_type: string;
      media_asset_id?: string;
      body: { alt_text?: string };
    }[];
    assert.equal(mats.length, 3);
    assert.equal(mats[0].material_type, "RICH_TEXT");
    assert.equal(mats[1].material_type, "RICH_TEXT");
    assert.equal(mats[2].material_type, "IMAGE");
    assert.equal(mats[2].media_asset_id, "img-1");
    assert.equal(mats[2].body.alt_text, "Lịch trình hội thảo");
  });

  it("nhóm Part 6 đính kèm ảnh minh họa giữ nguyên b1..b4 và Part 7 hỗ trợ ảnh READING_DOCUMENT nhiều tài liệu", () => {
    const image = { id: "img-inv", filename: "invoice.png", durationMs: null };
    const p6WithImg: QuestionGroupDraft = {
      partNumber: 6,
      difficulty: "MEDIUM",
      title: "P6 Memo + Diagram",
      audio: null,
      image,
      imageAlt: "Sơ đồ tầng",
      transcriptText: "",
      passageText:
        "A {{blank:b1}} B {{blank:b2}}\n\n{{blank:b3}} C {{blank:b4}}",
      children: Array.from({ length: 4 }, () => ({ ...choice, prompt: "" })),
    };
    assert.equal(groupError(p6WithImg), null);
    const builtP6 = buildGroupData(p6WithImg);
    const p6Mats = builtP6.materials as { body: { document_role?: string } }[];
    assert.equal(p6Mats.length, 2);
    assert.equal(p6Mats[1].body.document_role, "ILLUSTRATION");
    assert.deepEqual(
      (builtP6.children as { blank_key?: string }[]).map((c) => c.blank_key),
      ["b1", "b2", "b3", "b4"]
    );

    const p7Docs: QuestionGroupDraft = {
      partNumber: 7,
      difficulty: "MEDIUM",
      title: "P7 Invoice + Reply",
      audio: null,
      image: null,
      imageAlt: "",
      transcriptText: "",
      passageText: "",
      documents: [
        {
          ...emptyPart7Doc(),
          mode: "IMAGE",
          documentKind: "INVOICE",
          title: "Invoice #2026",
          image,
          imageAlt: "Vendor invoice scan",
        },
        {
          ...emptyPart7Doc(),
          mode: "IMAGE_TEXT",
          documentKind: "EMAIL",
          title: "Reply Email",
          text: "Please pay today.",
          image: { id: "img-2", filename: "stamp.png" },
          imageAlt: "Paid stamp",
        },
      ],
      children: [choice, choice],
    };
    assert.equal(groupError(p7Docs), null);
    const builtP7 = buildGroupData(p7Docs);
    const p7Mats = builtP7.materials as {
      material_key: string;
      material_type: string;
      body: { document_role?: string };
    }[];
    assert.deepEqual(
      p7Mats.map((m) => [
        m.material_key,
        m.material_type,
        m.body.document_role ?? null,
      ]),
      [
        ["doc1", "IMAGE", "READING_DOCUMENT"],
        ["doc2", "RICH_TEXT", null],
        ["doc2_img", "IMAGE", "READING_DOCUMENT"],
      ]
    );
    assert.match(
      groupError({
        ...p7Docs,
        documents: [
          { ...emptyPart7Doc(), mode: "IMAGE", image, imageAlt: " " },
        ],
      }) ?? "",
      /mô tả ảnh/
    );
  });
});

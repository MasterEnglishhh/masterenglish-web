import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  applyGroupEdit,
  applyQuestionEdit,
  applySetEdit,
  groupEditError,
  toGroupEdit,
  toQuestionEdit,
  toSetEdit,
} from "./draft-edits.model";
import {
  applyDeckDraft,
  applyLessonDraft,
  applyWordDraft,
  emptySense,
  lessonData,
  toLessonDraft,
  toWordDraft,
  wordCreatePayload,
  wordError,
} from "./draft-forms.model";

/** Dữ liệu đi qua JSON như khi gửi lên máy chủ: trường undefined bị bỏ. */
const wire = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const word = {
  lemma: "keep",
  language_code: "en",
  ipa: "/kiːp/",
  senses: [
    {
      id: "s1",
      sense_no: 1,
      part_of_speech: "VERB",
      cefr_level: "A2",
      meaning_vi: "giữ",
      definition_en: "to hold",
      examples: [
        {
          id: "e1",
          position: 1,
          example_en: "Keep it.",
          example_vi: "Giữ nó.",
        },
      ],
    },
    {
      id: "s2",
      sense_no: 2,
      part_of_speech: "NOUN",
      cefr_level: "C1",
      meaning_vi: "tiền ăn ở",
      examples: [],
    },
  ],
};

describe("draft-forms.model & draft-edits.model", () => {
  it("từ vựng: đọc rồi ghép lại không đổi gì, kể cả id nghĩa và trường form không có", () => {
    const draft = toWordDraft(word);
    assert.ok(draft);
    assert.deepEqual(wire(applyWordDraft(word, draft)), word);
  });

  it("từ vựng: thêm nghĩa mới giữ id nghĩa cũ và đánh lại số thứ tự", () => {
    const draft = toWordDraft(word);
    assert.ok(draft);
    draft.senses.reverse().push({ ...emptySense(), meaningVi: "mới" });
    const senses = wire(applyWordDraft(word, draft)).senses as {
      id: string;
      sense_no: number;
    }[];
    assert.deepEqual(senses.map((s) => [s.id, s.sense_no]).slice(0, 2), [
      ["s2", 1],
      ["s1", 2],
    ]);
    assert.equal(senses[2].sense_no, 3);
    assert.match(senses[2].id, /^[0-9a-f-]{36}$/);
  });

  it("từ vựng có trường lạ trong nghĩa: không mở form để khỏi làm mất trường đó", () => {
    assert.equal(
      toWordDraft({ ...word, senses: [{ ...word.senses[0], audio_id: "x" }] }),
      null
    );
  });

  it("tạo từ nhiều nghĩa: nghĩa đầu ở trường phẳng, phần còn lại ở extraSenses", () => {
    const draft = toWordDraft(word);
    assert.ok(draft);
    assert.equal(wordError(draft), null);
    const payload = wordCreatePayload(draft, "src-1");
    assert.equal(payload.meaningVi, "giữ");
    assert.deepEqual(payload.examplesVi, ["Giữ nó."]);
    assert.deepEqual(
      payload.extraSenses?.map((s) => s.meaningVi),
      ["tiền ăn ở"]
    );
    assert.match(
      wordError({ ...draft, senses: [{ ...emptySense() }] }) ?? "",
      /Nghĩa 1/
    );
  });

  const lesson = {
    topic_id: "t1",
    pinned_topic_revision_id: "r1",
    slug: "at-on-in",
    title: "At / on / in",
    estimated_minutes: 10,
    sort_order: 2,
    body: {
      blocks: [
        { type: "heading", text: "Quy tắc" },
        { type: "paragraph", text: "Dùng at cho giờ." },
        { type: "example", example_en: "At 9.", example_vi: null },
        { type: "note", text: "Ngoại lệ." },
      ],
    },
  };

  it("bài học: nhiều khối đọc rồi ghép lại giữ nguyên, khối bảng thì chỉ sửa JSON", () => {
    const draft = toLessonDraft(lesson);
    assert.ok(draft);
    assert.equal(draft.blocks.length, 4);
    assert.deepEqual(wire(applyLessonDraft(lesson, draft)), lesson);
    const table = {
      ...lesson,
      body: { blocks: [{ type: "table", rows: [["a"]] }] },
    };
    assert.equal(toLessonDraft(table), null);
    assert.equal(
      lessonData({
        ...draft,
        blocks: [...draft.blocks, { kind: "note", text: " " }],
      }).body.blocks.length,
      4
    );
  });

  it("bộ thẻ: sửa tiêu đề giữ nguyên danh sách thẻ", () => {
    const deck = {
      title: "A",
      level: "B1",
      members: [{ word_sense_id: "s1" }],
    };
    assert.deepEqual(
      applyDeckDraft(deck, { title: " B ", description: "", level: "B2" })
        .members,
      deck.members
    );
  });

  const question = {
    category: "TOEIC",
    part_number: 5,
    prompt: "She ___.",
    options: [
      { id: "o1", position: 1, body: "go" },
      { id: "o2", position: 2, body: "goes" },
    ],
    answer_key: { correctOptionId: "o2" },
    explanation: "Ngôi thứ ba.",
    materials: [{ material_key: "photo", media_asset_id: "m1" }],
  };

  it("câu hỏi: đổi chữ và đáp án đúng nhưng giữ id lựa chọn và học liệu", () => {
    const edit = toQuestionEdit(question);
    assert.ok(edit);
    assert.deepEqual(wire(applyQuestionEdit(question, edit)), question);
    const next = applyQuestionEdit(question, {
      ...edit,
      options: ["went ", "goes"],
      correctIndex: 0,
    });
    assert.deepEqual(
      (next.options as { id: string; body: string }[]).map((o) => [
        o.id,
        o.body,
      ]),
      [
        ["o1", "went"],
        ["o2", "goes"],
      ]
    );
    assert.equal(
      (next.answer_key as { correctOptionId: string }).correctOptionId,
      "o1"
    );
    assert.deepEqual(next.materials, question.materials);
    assert.equal(
      toQuestionEdit({ ...question, part_number: 2, prompt: undefined })
        ?.hasPrompt,
      false
    );
  });

  const group = {
    title: "Nhóm 6",
    materials: [
      {
        material_key: "doc1",
        material_type: "RICH_TEXT",
        body: {
          document_kind: "NOTICE",
          blocks: [
            {
              type: "paragraph",
              inlines: [
                { type: "text", text: "A " },
                { type: "blank", blank_key: "b1" },
              ],
            },
            { type: "paragraph", inlines: [{ type: "text", text: "Hết." }] },
          ],
        },
      },
    ],
  };

  it("nhóm Part 6: văn bản có ô trống đọc ra chữ rồi ghép lại như cũ", () => {
    const edit = toGroupEdit(group);
    assert.equal(edit.passageText, "A {{blank:b1}}\n\nHết.");
    assert.equal(edit.transcriptText, null);
    assert.deepEqual(wire(applyGroupEdit(group, edit)), group);
    assert.match(
      groupEditError(group, { ...edit, passageText: "a\n---\nb" }) ?? "",
      /1 văn bản/
    );
  });

  it("nhóm nghe: transcript nhiều người nói sửa được, người nói lạ thì chỉ sửa JSON", () => {
    const listening = {
      title: "Nhóm 3",
      materials: [
        {
          material_type: "AUDIO",
          media_asset_id: "a1",
          body: { duration_seconds: 30 },
        },
        {
          material_type: "TRANSCRIPT",
          body: {
            segments: [
              { type: "speech", speaker: "W-Am", text: "Hi." },
              { type: "speech", speaker: "M-Cn", text: "Hello." },
            ],
          },
        },
      ],
    };
    const edit = toGroupEdit(listening);
    assert.equal(edit.transcriptText, "W-Am: Hi.\nM-Cn: Hello.");
    const next = applyGroupEdit(listening, {
      ...edit,
      transcriptText: "W-Am: Hey.",
    });
    const mats = next.materials as { body?: { segments?: unknown } }[];
    assert.deepEqual(mats[1].body?.segments, [
      { type: "speech", speaker: "W-Am", text: "Hey." },
    ]);
    assert.deepEqual(mats[0], listening.materials[0]);
    const odd = structuredClone(listening);
    const segments = odd.materials[1].body.segments;
    if (!segments) throw new Error("expected segments");
    segments[0].speaker = "Narrator";
    assert.equal(toGroupEdit(odd).transcriptText, null);
  });

  it("bộ đề: thứ tự câu và nhóm đọc ra rồi ghép lại như cũ", () => {
    const set = {
      title: "Đề 1",
      selection_mode: "FIXED",
      time_limit_seconds: 600,
      items: [
        { position: 1, question_id: "q1" },
        { position: 2, group_id: "g1" },
      ],
    };
    const edit = toSetEdit(set);
    assert.equal(edit.timeLimitMinutes, "10");
    assert.deepEqual(wire(applySetEdit(set, edit)), {
      ...set,
      description: null,
    });
    assert.equal(toSetEdit({ ...set, selection_mode: "DYNAMIC" }).items, null);
  });

  it("nhóm đã lưu: thay được audio Part 3 và ảnh hóa đơn Part 7 giữ nguyên document_role", () => {
    const part3 = {
      title: "P3",
      materials: [
        {
          material_key: "audio",
          material_type: "AUDIO",
          visibility: "BEFORE_SUBMIT",
          position: 1,
          media_asset_id: "a1",
          body: { duration_seconds: 30 },
        },
        {
          material_key: "transcript",
          material_type: "TRANSCRIPT",
          visibility: "AFTER_SUBMIT",
          position: 2,
          body: {
            segments: [{ type: "speech", speaker: "W-Am", text: "Hi." }],
          },
        },
      ],
    };
    const edit3 = toGroupEdit(part3);
    assert.equal(edit3.mediaItems.length, 1);
    assert.equal(
      groupEditError(part3, {
        ...edit3,
        mediaItems: [{ ...edit3.mediaItems[0], media: null }],
      }),
      "Vui lòng chọn hoặc tải lên tệp học liệu."
    );
    const next3 = applyGroupEdit(part3, {
      ...edit3,
      mediaItems: [
        {
          ...edit3.mediaItems[0],
          media: { id: "a2", filename: "new.mp3", durationMs: 44200 },
        },
      ],
    });
    const mats3 = next3.materials as {
      media_asset_id?: string;
      body?: { duration_seconds?: number };
    }[];
    assert.equal(mats3[0].media_asset_id, "a2");
    assert.equal(mats3[0].body?.duration_seconds, 45);

    const part7Inv = {
      title: "P7 Invoice",
      materials: [
        {
          material_key: "doc1",
          material_type: "IMAGE",
          visibility: "BEFORE_SUBMIT",
          position: 1,
          media_asset_id: "img1",
          body: {
            alt_text: "Old scan",
            document_role: "READING_DOCUMENT",
            document_kind: "INVOICE",
            title: "Invoice #1",
          },
        },
      ],
    };
    const edit7 = toGroupEdit(part7Inv);
    assert.match(
      groupEditError(part7Inv, {
        ...edit7,
        mediaItems: [{ ...edit7.mediaItems[0], altText: " " }],
      }) ?? "",
      /mô tả ảnh/
    );
    const next7 = applyGroupEdit(part7Inv, {
      ...edit7,
      title: "P7 Updated",
      mediaItems: [
        {
          ...edit7.mediaItems[0],
          media: { id: "img2", filename: "inv2.png" },
          altText: "New scan",
        },
      ],
    });
    const mats7 = next7.materials as {
      media_asset_id?: string;
      body?: {
        alt_text?: string;
        document_role?: string;
        document_kind?: string;
      };
    }[];
    assert.equal(next7.title, "P7 Updated");
    assert.equal(mats7[0].media_asset_id, "img2");
    assert.equal(mats7[0].body?.alt_text, "New scan");
    assert.equal(mats7[0].body?.document_role, "READING_DOCUMENT");
    assert.equal(mats7[0].body?.document_kind, "INVOICE");
  });
});

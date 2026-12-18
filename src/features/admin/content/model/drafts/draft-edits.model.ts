/**
 * Sửa câu hỏi, nhóm câu và bộ đề bằng form: chỉ đổi phần chữ, giữ nguyên id lựa chọn, học liệu và liên kết.
 * Trả null khi snapshot có cấu trúc form không thể hiện được; khi đó chỉ sửa bằng JSON.
 */
import {
  buildSetItems,
  documents,
  paragraphs,
  segments,
  type ChoiceDraft,
  type MediaPick,
  type SetItemDraft,
} from "../content-payloads.model.ts";
import { isJson } from "./draft-forms.model.ts";

type Json = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value : "");
const onlyKeys = (value: Json, keys: string[]) =>
  Object.keys(value).every((key) => keys.includes(key));

// ---------- Câu hỏi ----------

export interface QuestionEdit extends ChoiceDraft {
  /** Part 1/2 TOEIC không có đề bài viết. */
  hasPrompt: boolean;
}

export function toQuestionEdit(data: Json): QuestionEdit | null {
  const options = data.options;
  if (!Array.isArray(options) || options.length === 0) return null;
  if (
    !options.every(
      (option) =>
        isJson(option) &&
        typeof option.id === "string" &&
        typeof option.body === "string"
    )
  )
    return null;
  const correctId = isJson(data.answer_key)
    ? data.answer_key.correctOptionId
    : undefined;
  const correctIndex = (options as Json[]).findIndex(
    (option) => option.id === correctId
  );
  if (correctIndex < 0) return null;
  const part = data.category === "TOEIC" ? data.part_number : null;
  return {
    hasPrompt: part !== 1 && part !== 2,
    prompt: text(data.prompt),
    options: (options as Json[]).map((option) => text(option.body)),
    correctIndex,
    explanation: text(data.explanation),
  };
}

export function questionEditError(edit: QuestionEdit): string | null {
  if (edit.hasPrompt && !edit.prompt.trim())
    return "Vui lòng nhập nội dung câu hỏi.";
  if (edit.options.some((option) => !option.trim()))
    return "Vui lòng nhập đủ các đáp án.";
  return edit.explanation.trim() ? null : "Vui lòng nhập giải thích đáp án.";
}

/** Câu Part 6 được để trống đề bài: khi đó bỏ trường prompt. */
export function applyQuestionEdit(data: Json, edit: QuestionEdit): Json {
  const options: Json[] = (data.options as Json[]).map((option, index) => ({
    ...option,
    body: edit.options[index].trim(),
  }));
  return {
    ...data,
    ...(edit.hasPrompt ? { prompt: edit.prompt.trim() || undefined } : {}),
    options,
    answer_key: {
      ...(isJson(data.answer_key) ? data.answer_key : {}),
      correctOptionId: options[edit.correctIndex].id,
    },
    explanation: edit.explanation.trim(),
  };
}

// ---------- Nhóm câu ----------

export interface GroupMediaEdit {
  materialIndex: number;
  materialKey: string;
  mediaType: "AUDIO" | "IMAGE";
  media: MediaPick | null;
  altText: string;
  title: string;
}

export interface GroupEdit {
  title: string;
  /** null: transcript không sửa được bằng form (hoặc nhóm không có transcript). */
  transcriptText: string | null;
  passageText: string | null;
  mediaItems: GroupMediaEdit[];
}

const materialsOf = (data: Json) =>
  Array.isArray(data.materials) ? data.materials.filter(isJson) : [];

function transcriptText(material: Json | undefined): string | null {
  const segs = isJson(material?.body) ? material.body.segments : null;
  if (!Array.isArray(segs) || segs.length === 0) return null;
  const lines = segs.map((seg) =>
    isJson(seg) &&
    seg.type === "speech" &&
    onlyKeys(seg, ["type", "speaker", "text"])
      ? `${text(seg.speaker)}: ${text(seg.text)}`
      : null
  );
  if (lines.includes(null)) return null;
  const joined = lines.join("\n");
  // Người nói lạ (ngoài danh sách form hiểu) thì không đọc lại được: giữ nguyên, chỉ sửa JSON.
  return segments(joined).includes(null) ? null : joined;
}

function documentText(material: Json): string | null {
  const blocks = isJson(material.body) ? material.body.blocks : null;
  if (!Array.isArray(blocks)) return null;
  const out: string[] = [];
  for (const block of blocks) {
    if (
      !isJson(block) ||
      block.type !== "paragraph" ||
      !Array.isArray(block.inlines)
    )
      return null;
    let paragraph = "";
    for (const inline of block.inlines) {
      if (
        isJson(inline) &&
        inline.type === "text" &&
        onlyKeys(inline, ["type", "text"])
      )
        paragraph += text(inline.text);
      else if (
        isJson(inline) &&
        inline.type === "blank" &&
        onlyKeys(inline, ["type", "blank_key"])
      )
        paragraph += `{{blank:${text(inline.blank_key)}}}`;
      else return null;
    }
    out.push(paragraph);
  }
  return out.join("\n\n");
}

const richTexts = (data: Json) =>
  materialsOf(data).filter((m) => m.material_type === "RICH_TEXT");

function extractGroupMedia(data: Json): GroupMediaEdit[] {
  const out: GroupMediaEdit[] = [];
  if (!Array.isArray(data.materials)) return out;
  data.materials.forEach((material, materialIndex) => {
    if (!isJson(material)) return;
    const type = text(material.material_type);
    if (type !== "AUDIO" && type !== "IMAGE") return;
    const body = isJson(material.body) ? material.body : {};
    const mediaId = text(material.media_asset_id) || text(material.media_id);
    const key = text(material.material_key);
    const durationSec =
      typeof body.duration_seconds === "number" ? body.duration_seconds : null;
    out.push({
      materialIndex,
      materialKey: key,
      mediaType: type,
      media: mediaId
        ? {
            id: mediaId,
            filename: text(body.title) || key || mediaId,
            durationMs:
              durationSec !== null && durationSec > 0
                ? durationSec * 1000
                : null,
          }
        : null,
      altText: text(body.alt_text),
      title: text(body.title),
    });
  });
  return out;
}

export function toGroupEdit(data: Json): GroupEdit {
  const docs = richTexts(data).map(documentText);
  return {
    title: text(data.title),
    transcriptText: transcriptText(
      materialsOf(data).find((m) => m.material_type === "TRANSCRIPT")
    ),
    passageText:
      docs.length > 0 && !docs.includes(null) ? docs.join("\n---\n") : null,
    mediaItems: extractGroupMedia(data),
  };
}

export function groupEditError(data: Json, edit: GroupEdit): string | null {
  if (!edit.title.trim()) return "Vui lòng nhập tiêu đề nhóm.";
  if (edit.transcriptText !== null) {
    const lines = segments(edit.transcriptText);
    if (lines.length === 0 || lines.includes(null))
      return 'Mỗi dòng transcript phải theo dạng "W-Am: lời thoại".';
  }
  if (
    edit.passageText !== null &&
    documents(edit.passageText).length !== richTexts(data).length
  )
    return `Giữ đúng ${richTexts(data).length} văn bản, cách nhau bằng dòng ---.`;
  for (const item of edit.mediaItems ?? []) {
    if (!item.media) return "Vui lòng chọn hoặc tải lên tệp học liệu.";
    if (item.mediaType === "IMAGE" && !item.altText.trim())
      return "Vui lòng nhập mô tả ảnh.";
  }
  return null;
}

export function applyGroupEdit(data: Json, edit: GroupEdit): Json {
  const docs = edit.passageText === null ? [] : documents(edit.passageText);
  const mediaByIndex = new Map(
    (edit.mediaItems ?? []).map((item) => [item.materialIndex, item])
  );
  let docIndex = 0;
  const materials = Array.isArray(data.materials)
    ? data.materials.map((material, index) => {
        if (!isJson(material)) return material;
        const body = isJson(material.body) ? material.body : null;
        if (
          material.material_type === "TRANSCRIPT" &&
          edit.transcriptText !== null &&
          body
        )
          return {
            ...material,
            body: { ...body, segments: segments(edit.transcriptText) },
          };
        if (
          material.material_type === "RICH_TEXT" &&
          edit.passageText !== null &&
          body
        )
          return {
            ...material,
            body: { ...body, blocks: paragraphs(docs[docIndex++] ?? "") },
          };
        const mediaEdit = mediaByIndex.get(index);
        if (mediaEdit && mediaEdit.media) {
          const nextMaterial: Json = { ...material };
          if (
            typeof material.media_id === "string" &&
            !("media_asset_id" in material)
          )
            nextMaterial.media_id = mediaEdit.media.id;
          else nextMaterial.media_asset_id = mediaEdit.media.id;
          const nextBody: Json = { ...(body ?? {}) };
          if (mediaEdit.mediaType === "AUDIO") {
            if (
              typeof mediaEdit.media.durationMs === "number" &&
              mediaEdit.media.durationMs > 0
            )
              nextBody.duration_seconds = Math.max(
                1,
                Math.ceil(mediaEdit.media.durationMs / 1000)
              );
          } else {
            nextBody.alt_text = mediaEdit.altText.trim();
            if (mediaEdit.title.trim()) nextBody.title = mediaEdit.title.trim();
            else delete nextBody.title;
          }
          nextMaterial.body = nextBody;
          return nextMaterial;
        }
        return material;
      })
    : data.materials;
  return { ...data, title: edit.title.trim(), materials };
}

// ---------- Bộ đề ----------

export interface SetEdit {
  title: string;
  description: string;
  timeLimitMinutes: string;
  /** null: mục có cấu trúc lạ hoặc bộ đề chọn câu động, giữ nguyên danh sách. */
  items: SetItemDraft[] | null;
}

export function toSetEdit(data: Json): SetEdit {
  const raw = Array.isArray(data.items) ? data.items : [];
  const items = raw.every(
    (item) =>
      isJson(item) &&
      onlyKeys(item, ["position", "question_id", "group_id"]) &&
      typeof (item.question_id ?? item.group_id) === "string"
  )
    ? (raw as Json[]).map((item) => ({
        id: text(item.question_id ?? item.group_id),
        title: "",
        isGroup: typeof item.group_id === "string",
      }))
    : null;
  const seconds =
    typeof data.time_limit_seconds === "number"
      ? data.time_limit_seconds
      : null;
  return {
    title: text(data.title),
    description: text(data.description),
    timeLimitMinutes: seconds ? String(Math.round(seconds / 60)) : "",
    items: data.selection_mode === "DYNAMIC" ? null : items,
  };
}

export function applySetEdit(data: Json, edit: SetEdit): Json {
  return {
    ...data,
    title: edit.title.trim(),
    description: edit.description.trim() || null,
    time_limit_seconds: edit.timeLimitMinutes
      ? Number(edit.timeLimitMinutes) * 60
      : null,
    ...(edit.items ? { items: buildSetItems(edit.items) } : {}),
  };
}

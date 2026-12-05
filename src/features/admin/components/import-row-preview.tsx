"use client";

import { isRecord } from "@/lib/api-validation";
import type { ImportJobRowView, ImportReviewItem } from "../lib/admin-import-client";
import { MediaPreview } from "./content/media-preview";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Yêu cầu sửa",
  PUBLISHED: "Đã xuất bản",
  RETIRED: "Ngừng xuất bản",
};

const TYPE_LABELS: Record<string, string> = {
  QUESTION: "Câu hỏi",
  QUESTION_GROUP: "Nhóm câu hỏi",
  PRACTICE_SET: "Bộ đề luyện",
  WORD: "Từ vựng",
};

const txt = (value: unknown): string => (typeof value === "string" ? value : "");
const recs = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

function RichTextMaterial({ body }: { body: Record<string, unknown> }) {
  const title = txt(body.title);
  const kind = txt(body.document_kind);
  const blocks = recs(body.blocks);
  return (
    <div className="admin-import-doc">
      {(kind || title) && (
        <p className="admin-import-doc-title">
          {kind ? <span className="admin-badge">{kind}</span> : null}{" "}
          {title ? <strong>{title}</strong> : null}
        </p>
      )}
      {blocks.map((block, bIdx) => (
        <p key={bIdx} className="admin-import-doc-p">
          {recs(block.inlines).map((inline, iIdx) =>
            inline.type === "blank" ? (
              <span key={iIdx} className="admin-blank-chip">
                [ô trống: {txt(inline.blank_key) || txt(inline.key) || "?"}]
              </span>
            ) : (
              <span key={iIdx}>{txt(inline.text)}</span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}

export function MaterialBlock({ material }: { material: Record<string, unknown> }) {
  const matType = txt(material.material_type);
  const mediaId = txt(material.media_asset_id) || txt(material.media_id);
  const bodyObj = isRecord(material.body) ? material.body : null;

  if (matType === "RICH_TEXT" && bodyObj) return <RichTextMaterial body={bodyObj} />;

  if (matType === "TEXT") {
    return (
      <div className="admin-import-doc">
        <p className="admin-import-doc-p">{txt(material.body) || txt(material.text)}</p>
      </div>
    );
  }

  if (matType === "TABLE" && bodyObj) {
    const headers = Array.isArray(bodyObj.headers) ? bodyObj.headers : [];
    const rows = Array.isArray(bodyObj.rows) ? bodyObj.rows : [];
    return (
      <table className="admin-table admin-import-mini-table">
        {headers.length > 0 && (
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i}>{String(h)}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, rIdx) => (
            <tr key={rIdx}>
              {(Array.isArray(r) ? r : []).map((cell, cIdx) => (
                <td key={cIdx}>{String(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if ((matType === "IMAGE" || matType === "AUDIO") && mediaId) {
    const alt = bodyObj ? txt(bodyObj.alt_text) : undefined;
    const title = bodyObj ? txt(bodyObj.title) : "";
    const kind = bodyObj ? txt(bodyObj.document_kind) : "";
    return (
      <div className="admin-import-media">
        {(kind || title) && (
          <p className="admin-import-doc-title">
            {kind ? <span className="admin-badge">{kind}</span> : null}{" "}
            {title ? <strong>{title}</strong> : null}
          </p>
        )}
        <MediaPreview id={mediaId} mediaType={matType} alt={alt || undefined} />
        {alt && <p className="cell-sub">Mô tả ảnh: {alt}</p>}
      </div>
    );
  }

  if (matType === "TRANSCRIPT" && bodyObj) {
    const segments = recs(bodyObj.segments);
    return (
      <div className="admin-import-doc">
        <strong className="cell-sub">Lời thoại (Transcript)</strong>
        {segments.map((seg, i) => (
          <p key={i} className="admin-import-doc-p">
            <strong>{txt(seg.speaker) ? `${txt(seg.speaker)}: ` : ""}</strong>
            {txt(seg.text)}
          </p>
        ))}
      </div>
    );
  }

  return null;
}

function QuestionOptionsList({ data }: { data: Record<string, unknown> }) {
  const options = [...recs(data.options)].sort(
    (a, b) => Number(a.position ?? 0) - Number(b.position ?? 0),
  );
  if (!options.length) return null;
  const correct = isRecord(data.answer_key) ? data.answer_key.correctOptionId : null;
  const letters = ["A", "B", "C", "D", "E", "F"];
  return (
    <ul className="admin-import-options">
      {options.map((opt, idx) => {
        const isCorrect = typeof correct === "string" && correct === opt.id;
        return (
          <li key={txt(opt.id) || idx} className={isCorrect ? "is-correct" : undefined}>
            <span className="admin-import-opt-letter">{letters[idx] ?? idx + 1}.</span>{" "}
            <span>{txt(opt.body) || txt(opt.text)}</span>
            {isCorrect && <span className="admin-correct-badge">Đáp án đúng</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function ImportItemCard({
  data,
  headerLabel,
  status,
}: {
  data: Record<string, unknown>;
  headerLabel?: string;
  status?: string;
}) {
  const category = txt(data.category);
  const part = typeof data.part_number === "number" ? `Part ${data.part_number}` : "";
  const diff = txt(data.difficulty);
  const blankKey = txt(data.blank_key);
  const prompt = txt(data.prompt) || txt(data.title) || txt(data.lemma);
  const explanation = txt(data.explanation);
  const materials = recs(data.materials);
  const inlineChildren = recs(data.children).filter((child) => !child.question_id);
  const senses = recs(data.senses);
  const metaParts = [category, part, diff, blankKey ? `ô trống: ${blankKey}` : ""].filter(Boolean);

  return (
    <div className="admin-import-preview">
      {(headerLabel || status || metaParts.length > 0) && (
        <div className="admin-import-card-meta">
          {headerLabel && <strong>{headerLabel}</strong>}
          {metaParts.map((tag) => (
            <span key={tag} className="admin-badge">
              {tag}
            </span>
          ))}
          {status && <span className="admin-badge badge-review">{STATUS_LABELS[status] ?? status}</span>}
        </div>
      )}

      {prompt && <p className="admin-import-prompt">{prompt}</p>}
      {txt(data.ipa) && <p className="cell-sub">IPA: {txt(data.ipa)}</p>}

      {materials.map((mat, idx) => (
        <MaterialBlock key={txt(mat.material_key) || idx} material={mat} />
      ))}

      <QuestionOptionsList data={data} />

      {explanation && (
        <p className="admin-import-explanation">
          <strong>Giải thích:</strong> {explanation}
        </p>
      )}

      {senses.map((sense, idx) => (
        <div key={txt(sense.id) || idx} className="admin-import-doc">
          <p className="admin-import-doc-p">
            {[sense.part_of_speech, sense.cefr_level, sense.meaning_vi].map(txt).filter(Boolean).join(" · ")}
          </p>
          {recs(sense.examples).map((ex, eIdx) => (
            <p key={eIdx} className="cell-sub">
              {txt(ex.example_en)}
              {txt(ex.example_vi) ? ` — ${txt(ex.example_vi)}` : ""}
            </p>
          ))}
        </div>
      ))}

      {inlineChildren.length > 0 && (
        <div className="admin-import-children">
          {inlineChildren.map((child, idx) => (
            <ImportItemCard
              key={txt(child.external_key) || idx}
              data={child}
              headerLabel={`Câu con ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ImportRowPreview({
  row,
  onInspectItem,
}: {
  row: ImportJobRowView;
  onInspectItem?: (item: ImportReviewItem, row: ImportJobRowView) => void;
}) {
  const imported = row.reviewItems ?? [];
  if (!row.preview && !imported.length) return <span className="cell-sub">—</span>;

  return (
    <div className="admin-import-cell">
      {row.preview && !imported.length && <ImportItemCard data={row.preview} />}
      {imported.map((item, idx) => (
        <div key={item.itemId} className="admin-import-review-block">
          <ImportItemCard
            data={item.data}
            headerLabel={
              imported.length > 1
                ? `${TYPE_LABELS[item.contentType ?? ""] ?? "Mục"} #${idx + 1}`
                : TYPE_LABELS[item.contentType ?? ""]
            }
            status={item.status}
          />
          {onInspectItem && (
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => onInspectItem(item, row)}
            >
              Xem / Sửa bản nháp
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

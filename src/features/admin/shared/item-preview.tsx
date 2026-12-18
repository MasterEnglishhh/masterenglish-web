"use client";

import { Badge } from "@/components/ui/badge";
import { isRecord } from "@/lib/http/api-validation";
import { MediaPreview } from "../media/media-preview";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Bản nháp",
  IN_REVIEW: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Yêu cầu sửa",
  PUBLISHED: "Đã xuất bản",
  RETIRED: "Ngừng xuất bản",
};

const txt = (value: unknown): string =>
  typeof value === "string" ? value : "";
const recs = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

function RichTextMaterial({ body }: { body: Record<string, unknown> }) {
  const title = txt(body.title);
  const kind = txt(body.document_kind);
  const blocks = recs(body.blocks);
  return (
    <div className="rounded-card-sm border-border-subtle bg-lavender/20 space-y-1.5 border p-3 text-sm">
      {(kind || title) && (
        <p className="text-ink flex flex-wrap items-center gap-1.5 font-semibold">
          {kind ? <Badge variant="neutral">{kind}</Badge> : null}
          {title ? <strong>{title}</strong> : null}
        </p>
      )}
      {blocks.map((block, bIdx) => (
        <p key={bIdx} className="text-ink leading-relaxed">
          {recs(block.inlines).map((inline, iIdx) =>
            inline.type === "blank" ? (
              <span
                key={iIdx}
                className="bg-lavender-wash text-indigo-deep mx-0.5 inline-block rounded px-1.5 py-0.5 font-mono text-xs font-bold"
              >
                [ô trống: {txt(inline.blank_key) || txt(inline.key) || "?"}]
              </span>
            ) : (
              <span key={iIdx}>{txt(inline.text)}</span>
            )
          )}
        </p>
      ))}
    </div>
  );
}

export function MaterialBlock({
  material,
}: {
  material: Record<string, unknown>;
}) {
  const matType = txt(material.material_type);
  const mediaId = txt(material.media_asset_id) || txt(material.media_id);
  const bodyObj = isRecord(material.body) ? material.body : null;

  if (matType === "RICH_TEXT" && bodyObj)
    return <RichTextMaterial body={bodyObj} />;

  if (matType === "TEXT") {
    return (
      <div className="rounded-card-sm border-border-subtle bg-lavender/20 border p-3 text-sm">
        <p className="text-ink leading-relaxed">
          {txt(material.body) || txt(material.text)}
        </p>
      </div>
    );
  }

  if (matType === "TABLE" && bodyObj) {
    const headers = Array.isArray(bodyObj.headers) ? bodyObj.headers : [];
    const rows = Array.isArray(bodyObj.rows) ? bodyObj.rows : [];
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          {headers.length > 0 && (
            <thead>
              <tr>
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className="border-ink/10 bg-lavender/35 text-ink border-b px-2.5 py-1.5 font-extrabold"
                  >
                    {String(h)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((r, rIdx) => (
              <tr key={rIdx}>
                {(Array.isArray(r) ? r : []).map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className="border-ink/6 border-b px-2.5 py-1.5"
                  >
                    {String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if ((matType === "IMAGE" || matType === "AUDIO") && mediaId) {
    const alt = bodyObj ? txt(bodyObj.alt_text) : undefined;
    const title = bodyObj ? txt(bodyObj.title) : "";
    const kind = bodyObj ? txt(bodyObj.document_kind) : "";
    return (
      <div className="rounded-card-sm border-border-subtle space-y-1.5 border bg-white/80 p-3">
        {(kind || title) && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs">
            {kind ? <Badge variant="neutral">{kind}</Badge> : null}
            {title ? <strong className="text-ink">{title}</strong> : null}
          </p>
        )}
        <MediaPreview id={mediaId} mediaType={matType} alt={alt || undefined} />
        {alt && <p className="text-text-muted text-xs">Mô tả ảnh: {alt}</p>}
      </div>
    );
  }

  if (matType === "TRANSCRIPT" && bodyObj) {
    const segments = recs(bodyObj.segments);
    return (
      <div className="rounded-card-sm border-border-subtle bg-lavender/20 space-y-1 border p-3 text-xs">
        <strong className="text-text-muted">Lời thoại</strong>
        {segments.map((seg, i) => (
          <p key={i} className="text-ink">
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
    (a, b) => Number(a.position ?? 0) - Number(b.position ?? 0)
  );
  if (!options.length) return null;
  const correct = isRecord(data.answer_key)
    ? data.answer_key.correctOptionId
    : null;
  const letters = ["A", "B", "C", "D", "E", "F"];
  return (
    <ul className="space-y-1 text-xs">
      {options.map((opt, idx) => {
        const isCorrect = typeof correct === "string" && correct === opt.id;
        return (
          <li
            key={txt(opt.id) || idx}
            className={
              isCorrect
                ? "text-success-ink flex flex-wrap items-center gap-1.5 font-bold"
                : "text-ink flex flex-wrap items-center gap-1.5"
            }
          >
            <span className="font-extrabold">{letters[idx] ?? idx + 1}.</span>
            <span>{txt(opt.body) || txt(opt.text)}</span>
            {isCorrect && <Badge variant="success">Đáp án đúng</Badge>}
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
  const part =
    typeof data.part_number === "number" ? `Part ${data.part_number}` : "";
  const diff = txt(data.difficulty);
  const blankKey = txt(data.blank_key);
  const prompt = txt(data.prompt) || txt(data.title) || txt(data.lemma);
  const explanation = txt(data.explanation);
  const materials = recs(data.materials);
  const inlineChildren = recs(data.children).filter(
    (child) => !child.question_id
  );
  const senses = recs(data.senses);
  const metaParts = [
    category,
    part,
    diff,
    blankKey ? `ô trống: ${blankKey}` : "",
  ].filter(Boolean);

  return (
    <div className="space-y-2 text-sm">
      {(headerLabel || status || metaParts.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {headerLabel && <strong className="text-ink">{headerLabel}</strong>}
          {metaParts.map((tag) => (
            <Badge key={tag} variant="neutral">
              {tag}
            </Badge>
          ))}
          {status && (
            <Badge variant="warning">{STATUS_LABELS[status] ?? status}</Badge>
          )}
        </div>
      )}

      {prompt && <p className="text-ink font-semibold">{prompt}</p>}
      {txt(data.ipa) && (
        <p className="text-text-muted text-xs">IPA: {txt(data.ipa)}</p>
      )}

      {materials.map((mat, idx) => (
        <MaterialBlock key={txt(mat.material_key) || idx} material={mat} />
      ))}

      <QuestionOptionsList data={data} />

      {explanation && (
        <p className="bg-mint/40 text-ink rounded px-2.5 py-1.5 text-xs">
          <strong>Giải thích:</strong> {explanation}
        </p>
      )}

      {senses.map((sense, idx) => (
        <div
          key={txt(sense.id) || idx}
          className="border-border-subtle bg-lavender/20 space-y-1 rounded border p-2 text-xs"
        >
          <p className="text-ink font-semibold">
            {[sense.part_of_speech, sense.cefr_level, sense.meaning_vi]
              .map(txt)
              .filter(Boolean)
              .join(" · ")}
          </p>
          {recs(sense.examples).map((ex, eIdx) => (
            <p key={eIdx} className="text-text-muted">
              {txt(ex.example_en)}
              {txt(ex.example_vi) ? ` — ${txt(ex.example_vi)}` : ""}
            </p>
          ))}
        </div>
      ))}

      {inlineChildren.length > 0 && (
        <div className="border-indigo/25 space-y-2 border-l-2 pl-3">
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

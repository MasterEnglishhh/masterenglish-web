"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import {
  emptyPart7Doc,
  type Part7DocMode,
  type Part7DocumentDraft,
  type QuestionGroupDraft,
} from "../../model/content-payloads.model";
import { MediaPicker } from "../../pickers/media-picker";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
  DraftRow,
} from "../editor/draft-field";

const PART7_KINDS: [string, string][] = [
  ["NOTICE", "Thông báo"],
  ["EMAIL", "Email"],
  ["INVOICE", "Hóa đơn"],
  ["ARTICLE", "Bài báo"],
  ["ADVERTISEMENT", "Quảng cáo"],
  ["WEB_PAGE", "Trang web"],
  ["SCHEDULE", "Lịch trình"],
  ["FORM", "Biểu mẫu"],
  ["MEMO", "Ghi nhớ"],
  ["LETTER", "Thư"],
  ["OTHER", "Khác"],
];

/** Danh sách 1–3 tài liệu Part 7 với ID ổn định để upload bất đồng bộ không ghi đè chỉnh sửa mới nhất. */
export function Part7DocumentsField({
  value,
  onChange,
}: {
  value: QuestionGroupDraft;
  onChange: (patch: Partial<QuestionGroupDraft>) => void;
}) {
  const [fallbackDocId] = useState(() => crypto.randomUUID());
  const part7Docs: (Part7DocumentDraft & { id: string })[] =
    value.documents && value.documents.length > 0
      ? value.documents.map((doc, idx) => ({
          ...doc,
          id: doc.id ?? `doc-legacy-${idx}`,
        }))
      : [
          {
            ...emptyPart7Doc(),
            id: fallbackDocId,
            mode:
              value.image && value.passageText.trim()
                ? "IMAGE_TEXT"
                : value.image
                  ? "IMAGE"
                  : "TEXT",
            text: value.passageText,
            image: value.image,
            imageAlt: value.imageAlt,
          },
        ];
  const latestDocsRef = useRef(part7Docs);
  const latestOnChangeRef = useRef(onChange);
  useEffect(() => {
    latestDocsRef.current = part7Docs;
    latestOnChangeRef.current = onChange;
  });

  const commit = (
    updater: (
      docs: (Part7DocumentDraft & { id: string })[]
    ) => (Part7DocumentDraft & { id: string })[]
  ) => {
    const next = updater(latestDocsRef.current);
    latestDocsRef.current = next;
    latestOnChangeRef.current({ documents: next });
  };
  const patchDocById = (docId: string, patch: Partial<Part7DocumentDraft>) =>
    commit((docs) =>
      docs.some((d) => d.id === docId)
        ? docs.map((d) => (d.id === docId ? { ...d, ...patch } : d))
        : docs
    );
  const moveDocById = (docId: string, delta: -1 | 1) =>
    commit((docs) => {
      const index = docs.findIndex((d) => d.id === docId);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= docs.length) return docs;
      const copy = [...docs];
      const [picked] = copy.splice(index, 1);
      copy.splice(target, 0, picked);
      return copy;
    });

  return (
    <div className="space-y-3">
      {part7Docs.map((doc, docIndex) => (
        <fieldset key={doc.id} className={ADMIN_FIELDSET_CLASS}>
          <legend className="text-ink px-1 text-sm font-extrabold">
            Tài liệu {docIndex + 1}
          </legend>
          <DraftRow>
            <DraftField label="Định dạng tài liệu">
              <select
                className={ADMIN_SELECT_CLASS}
                value={doc.mode}
                onChange={(e) =>
                  patchDocById(doc.id, { mode: e.target.value as Part7DocMode })
                }
              >
                <option value="TEXT">Văn bản</option>
                <option value="IMAGE">
                  Ảnh tài liệu · hóa đơn, bảng, tờ rơi...
                </option>
                <option value="IMAGE_TEXT">Ảnh kèm văn bản</option>
              </select>
            </DraftField>
            <DraftField label="Loại tài liệu">
              <select
                className={ADMIN_SELECT_CLASS}
                value={doc.documentKind}
                onChange={(e) =>
                  patchDocById(doc.id, { documentKind: e.target.value })
                }
              >
                {PART7_KINDS.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </DraftField>
          </DraftRow>
          <DraftField label="Tiêu đề tài liệu">
            <Input
              value={doc.title}
              onChange={(e) => patchDocById(doc.id, { title: e.target.value })}
              placeholder="Ví dụ: Invoice #2026"
            />
          </DraftField>
          {(doc.mode === "TEXT" || doc.mode === "IMAGE_TEXT") && (
            <DraftField label="Nội dung văn bản *">
              <Textarea
                value={doc.text}
                onChange={(e) => patchDocById(doc.id, { text: e.target.value })}
              />
            </DraftField>
          )}
          {(doc.mode === "IMAGE" || doc.mode === "IMAGE_TEXT") && (
            <>
              <MediaPicker
                label="Ảnh tài liệu *"
                mediaType="IMAGE"
                value={doc.image}
                onChange={(image) => patchDocById(doc.id, { image })}
              />
              {doc.image && (
                <DraftField label="Mô tả ảnh *">
                  <Input
                    value={doc.imageAlt}
                    onChange={(e) =>
                      patchDocById(doc.id, { imageAlt: e.target.value })
                    }
                  />
                </DraftField>
              )}
            </>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={docIndex === 0}
              onClick={() => moveDocById(doc.id, -1)}
            >
              Lên
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={docIndex === part7Docs.length - 1}
              onClick={() => moveDocById(doc.id, 1)}
            >
              Xuống
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={part7Docs.length <= 1}
              onClick={() =>
                commit((docs) =>
                  docs.length <= 1 ? docs : docs.filter((d) => d.id !== doc.id)
                )
              }
            >
              Xóa tài liệu
            </Button>
          </div>
        </fieldset>
      ))}
      {part7Docs.length < 3 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              commit((docs) =>
                docs.length >= 3
                  ? docs
                  : [...docs, { ...emptyPart7Doc(), id: crypto.randomUUID() }]
              )
            }
          >
            + Thêm tài liệu
          </Button>
        </div>
      )}
    </div>
  );
}

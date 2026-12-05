"use client";

import { useEffect, useRef } from "react";
import type { GroupEdit, GroupMediaEdit } from "../../lib/draft-edits";
import { DraftField } from "./draft-field";
import { MediaPicker } from "./media-picker";

type GroupPatch = Partial<GroupEdit> | ((prev: GroupEdit) => Partial<GroupEdit>);

/** Form sửa bản nháp nhóm câu hỏi: cho thay trực tiếp audio/ảnh, tiêu đề, transcript và văn bản. */
export function GroupFields({
  value,
  onChange,
}: {
  value: GroupEdit;
  onChange: (patch: GroupPatch) => void;
}) {
  const mediaItems = value.mediaItems ?? [];
  const latestMediaRef = useRef(mediaItems);
  const latestOnChangeRef = useRef(onChange);
  useEffect(() => {
    latestMediaRef.current = mediaItems;
    latestOnChangeRef.current = onChange;
  });

  const patchMediaByIndex = (materialIndex: number, patch: Partial<GroupMediaEdit>) => {
    const next = latestMediaRef.current.map((item) =>
      item.materialIndex === materialIndex ? { ...item, ...patch } : item
    );
    latestMediaRef.current = next;
    latestOnChangeRef.current({ mediaItems: next });
  };

  return (
    <>
      <DraftField label="Tiêu đề nhóm *">
        <input
          className="field-input"
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </DraftField>
      {mediaItems.map((item, idx) => (
        <fieldset key={`${item.materialIndex}-${item.materialKey}`} className="admin-preview-meta">
          <legend className="field-label">
            {item.mediaType === "AUDIO"
              ? `File âm thanh${item.materialKey ? ` (${item.materialKey})` : ""}`
              : `Ảnh học liệu${mediaItems.length > 1 ? ` #${idx + 1}` : ""}${item.materialKey ? ` (${item.materialKey})` : ""}`}
          </legend>
          <MediaPicker
            label={item.mediaType === "AUDIO" ? "Thay file âm thanh *" : "Thay tệp ảnh *"}
            mediaType={item.mediaType}
            value={item.media}
            onChange={(media) => patchMediaByIndex(item.materialIndex, { media })}
          />
          {item.mediaType === "IMAGE" && (
            <>
              <DraftField label="Mô tả ảnh (alt text) *">
                <input
                  className="field-input"
                  value={item.altText}
                  onChange={(e) => patchMediaByIndex(item.materialIndex, { altText: e.target.value })}
                />
              </DraftField>
              <DraftField label="Tiêu đề ảnh/tài liệu (tùy chọn)">
                <input
                  className="field-input"
                  value={item.title}
                  onChange={(e) => patchMediaByIndex(item.materialIndex, { title: e.target.value })}
                />
              </DraftField>
            </>
          )}
        </fieldset>
      ))}
      {value.transcriptText !== null && (
        <DraftField label="Transcript (mỗi dòng: W-Am: lời thoại)">
          <textarea
            className="admin-textarea"
            value={value.transcriptText}
            onChange={(e) => onChange({ transcriptText: e.target.value })}
          />
        </DraftField>
      )}
      {value.passageText !== null && (
        <DraftField label="Văn bản (giữ số dòng ---; ô trống viết {{blank:b1}})">
          <textarea
            className="admin-textarea"
            rows={10}
            value={value.passageText}
            onChange={(e) => onChange({ passageText: e.target.value })}
          />
        </DraftField>
      )}
      <p className="admin-modal-note">
        Câu hỏi con là các mục riêng: mở từng câu để sửa. Bảng hoặc thêm/xóa khối học liệu mới sửa ở phần JSON.
      </p>
    </>
  );
}

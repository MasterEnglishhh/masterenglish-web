"use client";

import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/forms/input";
import { Textarea } from "@/components/ui/forms/textarea";
import type {
  GroupEdit,
  GroupMediaEdit,
} from "../../model/drafts/draft-edits.model";
import { MediaPicker } from "../../pickers/media-picker";
import {
  ADMIN_FIELDSET_CLASS,
  ADMIN_NOTE_CLASS,
  DraftField,
} from "../editor/draft-field";

type GroupPatch =
  Partial<GroupEdit> | ((prev: GroupEdit) => Partial<GroupEdit>);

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

  const patchMediaByIndex = (
    materialIndex: number,
    patch: Partial<GroupMediaEdit>
  ) => {
    const next = latestMediaRef.current.map((item) =>
      item.materialIndex === materialIndex ? { ...item, ...patch } : item
    );
    latestMediaRef.current = next;
    latestOnChangeRef.current({ mediaItems: next });
  };

  return (
    <div className="space-y-3.5">
      <DraftField label="Tiêu đề nhóm *">
        <Input
          value={value.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </DraftField>
      {mediaItems.map((item, idx) => (
        <fieldset
          key={`${item.materialIndex}-${item.materialKey}`}
          className={ADMIN_FIELDSET_CLASS}
        >
          <legend className="text-ink px-1 text-sm font-extrabold">
            {item.mediaType === "AUDIO"
              ? `File âm thanh${item.materialKey ? ` (${item.materialKey})` : ""}`
              : `Ảnh học liệu${mediaItems.length > 1 ? ` #${idx + 1}` : ""}${item.materialKey ? ` · ${item.materialKey}` : ""}`}
          </legend>
          <MediaPicker
            label={
              item.mediaType === "AUDIO"
                ? "Thay file âm thanh *"
                : "Thay tệp ảnh *"
            }
            mediaType={item.mediaType}
            value={item.media}
            onChange={(media) =>
              patchMediaByIndex(item.materialIndex, { media })
            }
          />
          {item.mediaType === "IMAGE" && (
            <div className="space-y-3 pt-1">
              <DraftField label="Mô tả ảnh *">
                <Input
                  value={item.altText}
                  onChange={(e) =>
                    patchMediaByIndex(item.materialIndex, {
                      altText: e.target.value,
                    })
                  }
                />
              </DraftField>
              <DraftField label="Tiêu đề ảnh/tài liệu">
                <Input
                  value={item.title}
                  onChange={(e) =>
                    patchMediaByIndex(item.materialIndex, {
                      title: e.target.value,
                    })
                  }
                />
              </DraftField>
            </div>
          )}
        </fieldset>
      ))}
      {value.transcriptText !== null && (
        <DraftField label="Transcript · mỗi dòng: W-Am: lời thoại">
          <Textarea
            value={value.transcriptText}
            onChange={(e) => onChange({ transcriptText: e.target.value })}
          />
        </DraftField>
      )}
      {value.passageText !== null && (
        <DraftField label="Văn bản · giữ số dòng ---; ô trống viết {{blank:b1}}">
          <Textarea
            rows={10}
            value={value.passageText}
            onChange={(e) => onChange({ passageText: e.target.value })}
          />
        </DraftField>
      )}
      <p className={ADMIN_NOTE_CLASS}>
        Câu hỏi con là các mục riêng: mở từng câu để sửa. Bảng hoặc thêm/xóa
        khối học liệu mới sửa ở phần JSON.
      </p>
    </div>
  );
}

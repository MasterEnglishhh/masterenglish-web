"use client";

import { useEffect, useState } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import {
  fetchGrammarTopics,
  type GrammarTopicOption,
} from "../api/content-lookup.api";
import {
  ADMIN_NOTE_CLASS,
  ADMIN_SELECT_CLASS,
  DraftField,
} from "../drafts/editor/draft-field";

/** Chọn chủ điểm ngữ pháp đã xuất bản theo tên. */
export function TopicSelect({
  label,
  value,
  required = false,
  onChange,
}: {
  label: string;
  value: string;
  required?: boolean;
  onChange: (topicId: string) => void;
}) {
  const [topics, setTopics] = useState<GrammarTopicOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchGrammarTopics().then((res) => {
      if (!active) return;
      if (res.ok) setTopics(res.data);
      else setError(res.error.message);
    });
    return () => {
      active = false;
    };
  }, []);

  // Chủ điểm đã gắn nhưng không còn xuất bản vẫn hiện để không âm thầm bị bỏ khi lưu.
  const missing =
    value && topics && !topics.some((topic) => topic.id === value);
  return (
    <div className="space-y-1.5">
      <DraftField label={label}>
        <select
          className={ADMIN_SELECT_CLASS}
          value={value}
          required={required}
          disabled={!topics && !error}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">
            {topics ? "— Chọn chủ điểm —" : "Đang tải chủ điểm..."}
          </option>
          {missing && (
            <option value={value}>
              Chủ điểm chưa xuất bản · {value.slice(0, 8)}
            </option>
          )}
          {topics?.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>
      </DraftField>
      {error && (
        <ErrorState
          variant="inline"
          message={`Không tải được chủ điểm: ${error}`}
        />
      )}
      {topics?.length === 0 && (
        <span className={ADMIN_NOTE_CLASS}>
          Chưa có chủ điểm nào được xuất bản.
        </span>
      )}
    </div>
  );
}

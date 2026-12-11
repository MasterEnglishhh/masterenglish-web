"use client";

import { useEffect, useState } from "react";
import { fetchGrammarTopics, type GrammarTopicOption } from "../api/content-lookup.api";
import { DraftField } from "../drafts/draft-field";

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
      if (res.success) setTopics(res.data);
      else setError(res.error.message);
    });
    return () => {
      active = false;
    };
  }, []);

  // Chủ điểm đã gắn nhưng không còn xuất bản vẫn hiện để không âm thầm bị bỏ khi lưu.
  const missing = value && topics && !topics.some((topic) => topic.id === value);
  return (
    <div>
      <DraftField label={label}>
        <select
        className="admin-select"
        value={value}
        required={required}
        disabled={!topics && !error}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{topics ? "— Chọn chủ điểm —" : "Đang tải chủ điểm..."}</option>
        {missing && <option value={value}>Chủ điểm chưa xuất bản · {value.slice(0, 8)}</option>}
        {topics?.map((topic) => (
          <option key={topic.id} value={topic.id}>
            {topic.name}
          </option>
        ))}
        </select>
      </DraftField>
      {error && (
        <span role="alert" className="form-alert-error">
          Không tải được chủ điểm: {error}
        </span>
      )}
      {topics?.length === 0 && (
        <span className="admin-modal-note">Chưa có chủ điểm nào được xuất bản.</span>
      )}
    </div>
  );
}

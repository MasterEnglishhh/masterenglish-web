"use client";

import { useEffect, useState } from "react";
import { fetchWords } from "@/features/vocabulary/lib/vocabulary-client";
import type { WordListDto } from "@/features/vocabulary/types/vocabulary";

export interface SelectedDeckMember {
  wordId: string;
  senseId: string;
  label: string;
}

export function DeckMembersField({
  members,
  onChange,
}: {
  members: SelectedDeckMember[];
  onChange: (members: SelectedDeckMember[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [words, setWords] = useState<WordListDto[]>([]);
  const [status, setStatus] = useState("Nhập từ để tìm trong danh mục đã xuất bản.");

  useEffect(() => {
    const query = search.trim();
    if (!query) return;
    let current = true;
    const timer = setTimeout(async () => {
      const result = await fetchWords({ q: query, page: 0, size: 10 });
      if (!current) return;
      setWords(result.success ? result.data.items : []);
      setStatus(result.success
        ? result.data.items.length ? "" : "Không tìm thấy từ đã xuất bản."
        : result.error.message);
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search]);

  function searchWords(query: string) {
    setSearch(query);
    setWords([]);
    setStatus(query.trim() ? "Đang tìm từ…" : "Nhập từ để tìm trong danh mục đã xuất bản.");
  }

  return (
    <fieldset className="admin-source-field">
      <legend>Thẻ từ vựng</legend>
      <label className="admin-form-field">
        Tìm từ đã xuất bản
        <input className="admin-search-input" maxLength={150} value={search} onChange={(event) => searchWords(event.target.value)} />
      </label>
      {status && <p role="status">{status}</p>}
      {words.flatMap((word) => word.senses.map((sense) => {
        const label = `${word.lemma} · ${sense.meaningVi}`;
        const added = members.some((member) => member.senseId === sense.id);
        return (
          <button key={sense.id} type="button" className="btn-3d-outline btn-sm"
            disabled={added || members.length >= 100}
            onClick={() => onChange([...members, { wordId: word.id, senseId: sense.id, label }])}>
            {added ? "Đã thêm" : "Thêm"} {label}
          </button>
        );
      }))}
      {members.length > 0 && (
        <ol className="admin-selected-members">
          {members.map((member) => (
            <li key={member.senseId}>
              <span>{member.label}</span>
              <button type="button" className="btn-3d-outline btn-sm"
                aria-label={`Bỏ thẻ ${member.label}`}
                onClick={() => onChange(members.filter((entry) => entry.senseId !== member.senseId))}>
                Bỏ
              </button>
            </li>
          ))}
        </ol>
      )}
    </fieldset>
  );
}

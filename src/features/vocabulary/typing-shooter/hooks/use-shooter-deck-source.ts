"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchDeckCards, fetchDeckDetail } from "../../shared/vocabulary.api";
import { sanitizeTargetWord } from "../engine/typing-shooter-utils";
import type { ShooterWordItem } from "../model/typing-shooter";
import type { WordSenseCardDto } from "../../shared/vocabulary.model";

/**
 * Nạp danh sách từ từ deck hiện tại (tối đa 50 thẻ) và chuẩn hóa cho Word Strike.
 */
export function useShooterDeckSource(deckId: string | null) {
  const [title, setTitle] = useState("");
  const [rawCards, setRawCards] = useState<WordSenseCardDto[]>([]);
  const [loadedDeckId, setLoadedDeckId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!deckId) return;
    let active = true;
    void Promise.all([fetchDeckDetail(deckId), fetchDeckCards(deckId, { page: 0, size: 50 })]).then(
      ([detail, cards]) => {
        if (!active) return;
        if (!detail.ok) {
          setTitle("");
          setRawCards([]);
          setError(detail.error.message);
        } else if (!cards.ok) {
          setTitle("");
          setRawCards([]);
          setError(cards.error.message);
        } else {
          setError(null);
          setTitle(detail.data.title);
          setRawCards(cards.data.items);
        }
        setLoadedDeckId(deckId);
      },
    );
    return () => {
      active = false;
    };
  }, [deckId]);

  const words: ShooterWordItem[] = useMemo(() => {
    if (!deckId || loadedDeckId !== deckId) return [];
    const seen = new Set<string>();
    const result: ShooterWordItem[] = [];

    for (const card of rawCards) {
      const normalized = sanitizeTargetWord(card.lemma);
      if (normalized.length < 2 || normalized.length > 24) continue;
      if (seen.has(normalized)) continue;
      seen.add(normalized);

      result.push({
        wordSenseId: card.wordSenseId,
        headword: card.lemma,
        normalizedWord: normalized,
        meaningVi: card.meaningVi,
        ipa: card.ipa,
        partOfSpeech: card.partOfSpeech,
        audioUrl: card.audioUrl,
      });
    }
    return result;
  }, [deckId, loadedDeckId, rawCards]);

  return {
    deckTitle: title,
    words,
    isLoading: Boolean(deckId) && loadedDeckId !== deckId,
    error: deckId ? error : null,
  };
}

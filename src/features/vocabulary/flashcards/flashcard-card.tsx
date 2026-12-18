import { cn } from "@/lib/cn";
import { Repeat2 } from "lucide-react";
import type { WordSenseCardDto } from "../shared/vocabulary.model";
import { partOfSpeechLabels } from "../shared/vocabulary-presentation";
import { styles } from "../shared/vocabulary-styles";

/** Thẻ lật 3D kiểu sân khấu: có thẻ chờ phía sau, lật lò xo và hiệu ứng bay khi chấm điểm. */
export function FlashcardCard({
  card,
  nextCard,
  flipped,
  flying = null,
  disabled,
  onFlip,
}: {
  card: WordSenseCardDto;
  nextCard?: WordSenseCardDto | null;
  flipped: boolean;
  flying?: "AGAIN" | "HARD" | "GOOD" | null;
  disabled: boolean;
  onFlip: () => void;
}) {
  const example = card.examples[0];
  return (
    <div className={styles.flipStage}>
      {nextCard && (
        <div className={styles.flipPeek} aria-hidden="true">
          <span className={styles.lemma} lang="en">
            {nextCard.lemma}
          </span>
        </div>
      )}
      <button
        type="button"
        className={styles.flipCard}
        data-flipped={flipped}
        data-fly={flying ?? undefined}
        onClick={onFlip}
        disabled={disabled}
        aria-label={
          flipped ? "Xem lại mặt trước thẻ" : "Lật thẻ xem nghĩa tiếng Việt"
        }
        aria-pressed={flipped}
      >
        <span className={styles.flipCardInner}>
          <span className={styles.cardFace} aria-hidden={flipped}>
            <span className={styles.cardEyebrow}>BẠN CÓ NHỚ TỪ NÀY?</span>
            <span className={styles.lemma} lang="en">
              {card.lemma}
            </span>
            <span className={styles.ipa}>{card.ipa || ""}</span>
            <span className={styles.badges}>
              <span className={styles.badge}>
                {partOfSpeechLabels[card.partOfSpeech] || card.partOfSpeech}
              </span>
              <span className={styles.badge}>{card.cefrLevel}</span>
            </span>
            <span className={styles.flipHint}>
              <Repeat2 size={15} />
              Chạm hoặc nhấn Space để lật thẻ
            </span>
          </span>
          <span
            className={cn(styles.cardFace, styles.cardBack)}
            aria-hidden={!flipped}
          >
            <span className={styles.cardEyebrow}>NGHĨA & VÍ DỤ</span>
            <span className={styles.meaning}>{card.meaningVi}</span>
            {card.definitionEn && (
              <span className={styles.cardDefinition} lang="en">
                {card.definitionEn}
              </span>
            )}
            {example && (
              <span className={styles.cardExample}>
                <span lang="en">“{example.exampleEn}”</span>
                {example.exampleVi && <small>{example.exampleVi}</small>}
              </span>
            )}
            <span className={styles.flipHint}>
              <Repeat2 size={15} />
              Chạm để xem lại từ
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}

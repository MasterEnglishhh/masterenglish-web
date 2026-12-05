"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { flashcards, toeicAnswer, toeicOptions } from "@/features/learning/data/preview";
import styles from "./home-page.module.css";

const chapters = [
  { id: "grammar", label: "Ngữ pháp", href: "/learn/grammar" },
  { id: "vocabulary", label: "Từ vựng", href: "/learn/vocabulary" },
  { id: "toeic", label: "TOEIC", href: "/learn/toeic" },
] as const;

type Chapter = (typeof chapters)[number];

function ChapterExample({ id }: Pick<Chapter, "id">) {
  if (id === "grammar") {
    return (
      <>
        <p className={styles.exampleLabel} lang="en">Present perfect</p>
        <p className={styles.sample} lang="en">I <mark>have worked</mark> here for three years.</p>
        <p className={styles.translation}>Tôi đã làm việc ở đây được ba năm.</p>
        <div className={styles.note}>
          <span>Cấu trúc</span>
          <strong lang="en">have / has + past participle</strong>
        </div>
      </>
    );
  }

  if (id === "vocabulary") {
    const entry = flashcards[0];
    return (
      <>
        <p className={styles.exampleLabel}>Từ vựng · Danh từ</p>
        <p className={styles.sample} lang="en">{entry.word} <small>{entry.ipa}</small></p>
        <p className={styles.translation}>{entry.meaning}</p>
        <div className={styles.note}>
          <span>Ví dụ</span>
          <strong lang="en">{entry.example}</strong>
        </div>
      </>
    );
  }

  return (
    <>
      <p className={styles.exampleLabel} lang="en">TOEIC Reading · Part 5</p>
      <p className={styles.sample} lang="en">The report must be <mark>_____</mark> before the meeting begins.</p>
      <div className={styles.answers} lang="en">
        {toeicOptions.map(({ key, text }) => (
          <span key={key} data-correct={key === toeicAnswer}>
            <b>{key}</b>{text}{key === toeicAnswer && <Check size={14} aria-label="Đáp án đúng" />}
          </span>
        ))}
      </div>
    </>
  );
}

export function LearningPreview() {
  const [chapter, setChapter] = useState<Chapter>(chapters[0]);

  return (
    <div className={styles.stage} data-mode={chapter.id}>
      <div className={styles.stageInner}>
        <div className={styles.stageBar}>
          <div className={styles.selectors} role="group" aria-label="Chọn nội dung học để xem trước">
            {chapters.map((item) => (
              <button key={item.id} type="button" aria-pressed={chapter.id === item.id} aria-controls="chapter-preview" onClick={() => setChapter(item)}>
                {item.label}
              </button>
            ))}
          </div>
          <Link href={chapter.href} className={styles.textLink} aria-label={`Mở trang ${chapter.label}`}>Mở bài học <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div id="chapter-preview" className={styles.example} data-ui="learning-example" aria-live="polite" aria-atomic="true">
          <div className={styles.exampleContent} key={chapter.id}>
            <ChapterExample id={chapter.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

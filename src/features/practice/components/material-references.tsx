"use client";

import { materialId } from "./materials";
import type { MaterialRef, Question, PracticeGroup } from "../types/practice";

export function MaterialReferences({
  refs,
  question,
  group,
  label,
}: {
  refs: MaterialRef[];
  question: Question;
  group?: PracticeGroup;
  label: string;
}) {
  if (!refs.length) return null;
  return (
    <div className="practice-references">
      <span>{label}: </span>
      {refs.map((ref, i) => {
        const scope = question.materials.some(
          (m) => m.materialKey === ref.materialKey
        )
          ? question.snapshotId
          : (group?.groupSnapshotId ?? question.snapshotId);
        return (
          <a
            key={i}
            href={`#${materialId(scope, ref.materialKey, ref.anchor)}`}
            onClick={(event) => {
              if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              const target = document.getElementById(
                materialId(scope, ref.materialKey, ref.anchor)
              );
              if (!target) return;
              event.preventDefault();
              document
                .querySelectorAll(".practice-material-highlight")
                .forEach((element) =>
                  element.classList.remove("practice-material-highlight")
                );
              target.classList.add("practice-material-highlight");
              target.scrollIntoView({ block: "nearest", inline: "nearest" });
              if (
                !window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ) {
                target
                  .getAnimations()
                  .forEach((animation) => animation.cancel());
                target.animate(
                  [
                    {
                      backgroundColor: "var(--lavender-wash)",
                      outline: "3px solid var(--indigo)",
                    },
                    {
                      backgroundColor: "transparent",
                      outline: "3px solid transparent",
                    },
                  ],
                  { duration: 1400 }
                );
              }
            }}
          >
            {ref.materialKey}
            {ref.anchor ? ` / ${ref.anchor}` : ""}
          </a>
        );
      })}
    </div>
  );
}

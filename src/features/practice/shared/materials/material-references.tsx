"use client";

import { materialId } from "./materials";
import type {
  MaterialRef,
  PracticeGroup,
  Question,
} from "../model/practice.model";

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
    <div className="my-3 flex flex-wrap gap-2 text-[0.95rem]">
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
            className="inline-flex min-h-11 items-center px-1 underline underline-offset-[3px]"
            href={`#${materialId(scope, ref.materialKey, ref.anchor)}`}
            onClick={(event) => {
              if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              const target = document.getElementById(
                materialId(scope, ref.materialKey, ref.anchor)
              );
              if (!target) return;
              event.preventDefault();
              document
                .querySelectorAll('[data-highlighted="true"]')
                .forEach((element) =>
                  element.removeAttribute("data-highlighted")
                );
              target.setAttribute("data-highlighted", "true");
              target.scrollIntoView({ block: "nearest", inline: "nearest" });
              if (
                !window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ) {
                target
                  .getAnimations?.()
                  .forEach((animation) => animation.cancel());
                target.animate?.(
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
            {ref.anchor ? ` · ${ref.anchor}` : ""}
          </a>
        );
      })}
    </div>
  );
}

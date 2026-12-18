"use client";

import { Fragment, type ReactNode } from "react";
import {
  claimPracticeAudio,
  MaterialMedia,
  releasePracticeAudio,
} from "./material-media";
import type { Material } from "../model/practice.model";
import { formatSpeakerLabel } from "../review-format";

export { claimPracticeAudio, releasePracticeAudio };

const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const string = (v: unknown) => (typeof v === "string" ? v : "");
export const materialId = (
  scope: string,
  key: string,
  anchor?: string | null
) =>
  ["material", scope, key, ...(anchor ? [anchor] : [])]
    .map(encodeURIComponent)
    .join("-");

const HIGHLIGHT_CLASSES =
  "target:outline-2 target:outline-indigo target:outline-offset-4 target:bg-lavender-wash data-[highlighted=true]:outline-2 data-[highlighted=true]:outline-indigo data-[highlighted=true]:outline-offset-4 data-[highlighted=true]:bg-lavender-wash";

function Inlines({ nodes }: { nodes: unknown }) {
  if (!Array.isArray(nodes)) return null;
  return nodes.map((node, i) => {
    if (!record(node)) return null;
    if (node.type === "line_break") return <br key={i} />;
    if (node.type === "blank") {
      return (
        <span
          key={i}
          className="border-lavender-line bg-lavender-wash text-indigo-deep mx-[3px] inline-block rounded-[4px] border px-2 font-bold"
          aria-label={`Chỗ trống ${string(node.blank_key)}`}
        >
          ___ {string(node.blank_key)}
        </span>
      );
    }
    if (node.type === "insert") {
      return (
        <strong
          key={i}
          className="border-lavender-line bg-lavender-wash text-indigo-deep mx-[3px] inline-block rounded-[4px] border px-2 font-bold"
        >
          [{typeof node.position === "number" ? node.position : "?"}]
        </strong>
      );
    }
    if (node.type !== "text") return null;
    let content: ReactNode = string(node.text);
    if (Array.isArray(node.marks)) {
      if (node.marks.includes("BOLD")) content = <strong>{content}</strong>;
      if (node.marks.includes("ITALIC")) content = <em>{content}</em>;
      if (node.marks.includes("UNDERLINE")) content = <u>{content}</u>;
    }
    return <Fragment key={i}>{content}</Fragment>;
  });
}

function Body({ material, scope }: { material: Material; scope: string }) {
  const body = material.body;
  if (material.materialType === "AUDIO" || material.materialType === "IMAGE") {
    return <MaterialMedia material={material} />;
  }
  if (material.materialType === "TABLE") {
    return (
      <div
        className="max-w-full overflow-auto"
        tabIndex={0}
        role="region"
        aria-label={string(body.title) || "Bảng học liệu"}
      >
        <table className="my-4 w-full border-collapse">
          <caption className="text-start font-bold">
            {string(body.title)}
          </caption>
          <thead>
            <tr>
              {Array.isArray(body.headers) &&
                body.headers.map((h, i) => (
                  <th
                    key={i}
                    scope="col"
                    className="border-border-subtle min-w-[90px] border p-3 text-start"
                  >
                    {string(h)}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {Array.isArray(body.rows) &&
              body.rows.map((row, i) => (
                <tr key={i}>
                  {Array.isArray(row) &&
                    row.map((cell, j) => (
                      <td
                        key={j}
                        className="border-border-subtle min-w-[90px] border p-3 text-start"
                      >
                        {string(cell)}
                      </td>
                    ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (material.materialType === "CHAT") {
    return (
      <>
        <h4>{string(body.title) || "Đoạn hội thoại"}</h4>
        <ol className="grid list-none gap-3 p-0">
          {Array.isArray(body.messages) &&
            body.messages.map(
              (message, i) =>
                record(message) && (
                  <li
                    key={i}
                    id={materialId(
                      scope,
                      material.materialKey,
                      string(message.anchor)
                    )}
                    className={`rounded-control bg-lavender-wash scroll-mt-[90px] p-4 md:scroll-mt-[210px] ${HIGHLIGHT_CLASSES}`}
                  >
                    <strong>{string(message.author)}</strong>{" "}
                    <small>{string(message.time)}</small>
                    <p className="my-1">{string(message.text)}</p>
                  </li>
                )
            )}
        </ol>
      </>
    );
  }
  if (material.materialType === "TRANSCRIPT") {
    return (
      <>
        <h4>Bản chép lời</h4>
        {Array.isArray(body.segments) &&
          body.segments.map(
            (segment, i) =>
              record(segment) && (
                <p key={i}>
                  {segment.type === "speech" ? (
                    <>
                      {formatSpeakerLabel(string(segment.speaker)) && (
                        <strong>
                          {formatSpeakerLabel(string(segment.speaker))}:{" "}
                        </strong>
                      )}
                      {string(segment.text)}
                    </>
                  ) : segment.type === "pause" ? (
                    <em>
                      Nghỉ{" "}
                      {typeof segment.seconds === "number"
                        ? segment.seconds
                        : ""}{" "}
                      giây
                    </em>
                  ) : null}
                </p>
              )
          )}
      </>
    );
  }
  return (
    <>
      {string(body.title) && <h4>{string(body.title)}</h4>}
      {record(body.header) && (
        <dl className="text-[0.95rem]">
          {Object.entries(body.header).map(([key, value]) => (
            <div key={key} className="my-1.5 flex gap-3">
              <dt className="min-w-[70px] font-bold">
                {(
                  {
                    from: "From",
                    to: "To",
                    cc: "Cc",
                    subject: "Subject",
                    date: "Date",
                  } as Record<string, string>
                )[key] ?? key}
              </dt>
              <dd className="m-0">{string(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {Array.isArray(body.blocks) &&
        body.blocks.map((block, i) => {
          if (!record(block)) return null;
          if (block.type === "heading") {
            return (
              <h4 key={i}>
                <Inlines nodes={block.inlines} />
              </h4>
            );
          }
          if (block.type === "paragraph") {
            return (
              <p key={i}>
                <Inlines nodes={block.inlines} />
              </p>
            );
          }
          if (block.type === "list" && Array.isArray(block.items)) {
            const items = block.items.map(
              (item, j) =>
                record(item) && (
                  <li key={j}>
                    <Inlines nodes={item.inlines} />
                  </li>
                )
            );
            return block.ordered ? (
              <ol key={i}>{items}</ol>
            ) : (
              <ul key={i}>{items}</ul>
            );
          }
          return null;
        })}
    </>
  );
}

export function Materials({
  materials,
  scope,
  review = false,
}: {
  materials: Material[];
  scope: string;
  review?: boolean;
}) {
  return (
    <div className="grid gap-4">
      {materials
        .filter((m) => review || m.materialType !== "TRANSCRIPT")
        .toSorted((a, b) => a.position - b.position)
        .map((m) => (
          <section
            className={`min-w-0 scroll-mt-[90px] leading-[1.8] [overflow-wrap:anywhere] md:scroll-mt-[210px] ${HIGHLIGHT_CLASSES} [&_img]:rounded-control [&_audio]:my-4 [&_audio]:block [&_audio]:w-full [&_audio]:max-w-[540px] [&_img]:block [&_img]:h-auto [&_img]:max-w-[min(100%,500px)] [&_p]:whitespace-pre-wrap`}
            id={materialId(scope, m.materialKey)}
            key={m.materialKey}
            aria-label={`Học liệu ${m.materialKey}`}
          >
            <Body material={m} scope={scope} />
            {m.materialType !== "IMAGE" &&
              typeof m.body.caption === "string" && (
                <p className="italic">{m.body.caption}</p>
              )}
          </section>
        ))}
    </div>
  );
}

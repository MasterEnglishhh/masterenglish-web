"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  PlayCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PracticeSet } from "@/features/practice";
import { cn } from "@/lib/cn";
import { difficultyBadgeTone, difficultyLabel } from "../toeic.model";

export function ToeicSetCard({
  item,
  status,
}: {
  item: PracticeSet;
  status?: { hasInProgress: boolean; hasSubmitted: boolean };
}) {
  const isFull = item.partNumber === null;
  return (
    <Card
      variant="glass"
      padding="md"
      className="flex min-w-0 flex-col justify-between gap-3.5 break-words"
    >
      <article className="flex h-full flex-col justify-between gap-3.5">
        <div className="grid gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={isFull ? "neutral" : "indigo"}
              size="sm"
              className={cn(
                isFull
                  ? "bg-indigo border-transparent text-white"
                  : "bg-lavender-wash text-indigo-deep border-transparent"
              )}
            >
              {isFull ? "Full Test" : `Part ${item.partNumber}`}
            </Badge>
            {item.difficulty && (
              <Badge size="sm" className={difficultyBadgeTone[item.difficulty]}>
                {difficultyLabel[item.difficulty]}
              </Badge>
            )}
            {status?.hasInProgress ? (
              <Badge variant="warning" size="sm" className="border-warning">
                <PlayCircle size={13} aria-hidden />
                Đang làm dở
              </Badge>
            ) : status?.hasSubmitted ? (
              <Badge variant="success" size="sm">
                <CheckCircle2 size={13} aria-hidden />
                Đã làm
              </Badge>
            ) : null}
          </div>

          <h2 className="text-ink m-0 text-[1.2rem] leading-snug font-black">
            {item.title}
          </h2>

          <ul className="text-text-muted m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-[13.5px] font-semibold">
            <li className="inline-flex items-center gap-1.5">
              <Clock size={14} aria-hidden />
              <span>
                {item.timeLimitSeconds === null
                  ? "Không giới hạn"
                  : `${Math.ceil(item.timeLimitSeconds / 60)} phút`}
              </span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <FileText size={14} aria-hidden />
              <span>
                {item.questionCount === null
                  ? "Chọn khi mở đề"
                  : `${item.questionCount} câu`}
              </span>
            </li>
            {item.groupCount > 0 && (
              <li className="inline-flex items-center gap-1.5">
                <Layers size={14} aria-hidden />
                <span>{item.groupCount} nhóm</span>
              </li>
            )}
          </ul>
        </div>

        <div className="border-border-subtle flex items-center justify-between gap-3 border-t pt-3">
          <span className="section-kicker">
            {isFull ? "NHIỀU PART" : `PART ${item.partNumber}`}
          </span>
          <Link
            className={buttonVariants({ variant: "primary", size: "sm" })}
            href={`/learn/toeic?set=${encodeURIComponent(item.id)}`}
          >
            Chi tiết
            <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </article>
    </Card>
  );
}

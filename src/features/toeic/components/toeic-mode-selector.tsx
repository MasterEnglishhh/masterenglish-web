"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useStartAttempt,
  type PracticeSetAvailability,
  type PracticeSetDetail,
} from "@/features/practice";
import { cn } from "@/lib/cn";
import { practiceTimeOptions } from "../toeic.model";

export function ToeicModeSelector({
  setId,
  data,
  availability,
  availabilityChecking = false,
  availabilityError = null,
  onRetryAvailability,
  blocked,
}: {
  setId: string;
  data: PracticeSetDetail;
  availability: PracticeSetAvailability | null;
  availabilityChecking?: boolean;
  availabilityError?: string | null;
  onRetryAvailability?: () => void;
  blocked: boolean;
}) {
  const launch = useStartAttempt();
  const [activeTab, setActiveTab] = useState<"PRACTICE" | "EXAM">("PRACTICE");
  const [selectedParts, setSelectedParts] = useState<number[]>(() =>
    data.partBreakdown.map((p) => p.partNumber)
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<string>("");

  const supportsExam = data.partNumber === null;
  const effectiveTab = supportsExam ? activeTab : "PRACTICE";
  const canPickParts =
    data.partBreakdown.length > 1 &&
    data.selectionMode === "FIXED" &&
    data.category === "TOEIC";

  const allPartNumbers = useMemo(
    () => data.partBreakdown.map((p) => p.partNumber),
    [data.partBreakdown]
  );
  const allSelected =
    allPartNumbers.length > 0 && selectedParts.length === allPartNumbers.length;
  const sortedSelectedParts = useMemo(
    () => [...selectedParts].sort((a, b) => a - b),
    [selectedParts]
  );
  const timeLimitSeconds =
    timeLimitMinutes === "" ? null : Number(timeLimitMinutes) * 60;
  const examMinutes =
    data.timeLimitSeconds !== null
      ? Math.ceil(data.timeLimitSeconds / 60)
      : 120;

  function togglePart(partNumber: number) {
    launch.reset();
    setSelectedParts((prev) =>
      prev.includes(partNumber)
        ? prev.filter((p) => p !== partNumber)
        : [...prev, partNumber]
    );
  }

  function handleTabChange(next: string) {
    const mode = next === "EXAM" ? "EXAM" : "PRACTICE";
    if (mode === activeTab) return;
    launch.reset();
    setActiveTab(mode);
  }

  const practiceDisabled =
    blocked || launch.pending || (canPickParts && selectedParts.length === 0);

  return (
    <Card
      variant="glass"
      padding="none"
      className="grid gap-4 p-5 sm:p-7"
      aria-label="Chọn hình thức làm bài"
    >
      <Tabs value={effectiveTab} onValueChange={handleTabChange}>
        <TabsList aria-label="Chế độ làm bài TOEIC">
          <TabsTrigger value="PRACTICE">Luyện tập</TabsTrigger>
          {supportsExam && (
            <TabsTrigger value="EXAM">Làm full test</TabsTrigger>
          )}
        </TabsList>

        {availabilityChecking && (
          <p
            role="status"
            className="text-text-muted mt-3 text-sm font-semibold"
          >
            Đang kiểm tra trạng thái bộ đề...
          </p>
        )}
        {!availabilityChecking && availabilityError && (
          <ErrorState
            variant="inline"
            message={availabilityError}
            onRetry={onRetryAvailability}
          />
        )}
        {!availabilityChecking &&
          !availabilityError &&
          blocked &&
          availability && (
            <p
              role="status"
              className="text-text-muted mt-3 text-sm font-semibold"
            >
              Bộ đề tạm chưa sẵn sàng ({availability.status}).
            </p>
          )}

        <TabsContent value="PRACTICE" className="mt-4">
          {data.partBreakdown.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-ink m-0 text-[1.05rem] font-black">
                  {canPickParts
                    ? "Chọn phần thi muốn luyện"
                    : "Các phần thi trong bộ đề"}
                </h3>
                {canPickParts ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={allSelected}
                      onClick={() => {
                        launch.reset();
                        setSelectedParts(allPartNumbers);
                      }}
                    >
                      Chọn tất cả
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={selectedParts.length === 0}
                      onClick={() => {
                        launch.reset();
                        setSelectedParts([]);
                      }}
                    >
                      Bỏ chọn
                    </Button>
                  </div>
                ) : (
                  <span className="text-text-muted text-sm">
                    Bộ đề này luyện toàn bộ phần thi
                  </span>
                )}
              </div>

              <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2">
                {data.partBreakdown.map((part) => {
                  const checked = selectedParts.includes(part.partNumber);
                  const partInfo = (
                    <div className="grid min-w-0 gap-1">
                      <strong className="text-ink text-[14.5px] font-extrabold">
                        Part {part.partNumber} · {part.title}
                      </strong>
                      <span className="text-indigo-deep text-[12.5px] font-bold">
                        {part.questionCount === null
                          ? "Số câu được chọn khi bắt đầu"
                          : `${part.questionCount} câu`}
                        {part.groupCount ? ` · ${part.groupCount} nhóm` : ""}
                      </span>
                      {part.description && (
                        <p className="text-text-muted m-0 text-[13px] leading-normal">
                          {part.description}
                        </p>
                      )}
                    </div>
                  );
                  return (
                    <li key={part.partNumber}>
                      {canPickParts ? (
                        <label
                          className={cn(
                            "rounded-card-md flex cursor-pointer items-start gap-3 border-[1.5px] px-4 py-3.5 transition-colors",
                            checked
                              ? "border-indigo bg-lavender-wash"
                              : "border-border-subtle hover:border-indigo bg-[var(--glass-bg-solid)]"
                          )}
                        >
                          <input
                            type="checkbox"
                            className="accent-indigo mt-0.5 h-5 w-5 flex-none cursor-pointer"
                            checked={checked}
                            onChange={() => togglePart(part.partNumber)}
                          />
                          {partInfo}
                        </label>
                      ) : (
                        <div className="rounded-card-md border-border-subtle flex items-start gap-3 border-[1.5px] bg-[var(--glass-bg-solid)] px-4 py-3.5">
                          {partInfo}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="grid max-w-[320px] gap-2">
            <label
              htmlFor="toeic-time-limit"
              className="text-ink text-sm font-extrabold"
            >
              Giới hạn thời gian (Để trống để làm không giới hạn)
            </label>
            <select
              id="toeic-time-limit"
              className="rounded-card-sm border-border-subtle text-ink min-h-11 w-full border bg-[var(--glass-bg-solid)] px-3.5 py-2.5 text-base font-semibold sm:text-sm"
              value={timeLimitMinutes}
              onChange={(e) => {
                launch.reset();
                setTimeLimitMinutes(e.target.value);
              }}
            >
              <option value="">Không giới hạn</option>
              {practiceTimeOptions.map((mins) => (
                <option key={mins} value={String(mins)}>
                  {mins} phút
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="md"
              disabled={practiceDisabled}
              onClick={() =>
                void launch.start({
                  source: {
                    type: "PRACTICE_SET",
                    practiceSetId: setId,
                    ...(canPickParts
                      ? { partNumbers: sortedSelectedParts }
                      : {}),
                  },
                  mode: "PRACTICE",
                  timeLimitSeconds,
                })
              }
            >
              {launch.pending
                ? "Đang mở lượt..."
                : launch.hasRetry
                  ? "Thử lại lượt vừa mở"
                  : "LUYỆN TẬP"}
              <ArrowRight size={16} aria-hidden />
            </Button>
          </div>
        </TabsContent>

        {supportsExam && (
          <TabsContent value="EXAM" className="mt-4">
            <div className="rounded-card-md border-lavender-line bg-lavender-wash grid gap-2.5 border px-5 py-4.5">
              <p className="text-ink m-0 leading-relaxed font-bold">
                Sẵn sàng để bắt đầu làm full test? Để đạt được kết quả chính xác
                nhất, bạn hãy dành trọn {examMinutes} phút cho bài thi này.
              </p>
              <ul className="text-text-muted m-0 grid gap-1.5 pl-5 text-sm leading-normal">
                <li>
                  Bao gồm toàn bộ các phần của bộ đề theo đúng cấu trúc đề thi.
                </li>
                <li>
                  Đồng hồ đếm ngược {examMinutes} phút và tự động nộp bài khi
                  hết giờ.
                </li>
                <li>
                  Đáp án, giải thích và bản chép lời chi tiết được mở sau khi
                  nộp bài.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                size="md"
                disabled={blocked || launch.pending}
                onClick={() =>
                  void launch.start({
                    source: {
                      type: "PRACTICE_SET",
                      practiceSetId: setId,
                    },
                    mode: "EXAM",
                  })
                }
              >
                {launch.pending
                  ? "Đang mở phòng thi..."
                  : launch.hasRetry
                    ? "Thử lại mở phòng thi"
                    : "BẮT ĐẦU THI"}
                <ArrowRight size={16} aria-hidden />
              </Button>
            </div>
          </TabsContent>
        )}
      </Tabs>

      {launch.failure && (
        <ErrorState variant="inline" message={launch.failure} />
      )}
    </Card>
  );
}

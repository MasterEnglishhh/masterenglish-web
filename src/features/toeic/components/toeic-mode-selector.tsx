"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import {
  useStartAttempt,
  type PracticeSetAvailability,
  type PracticeSetDetail,
} from "@/features/practice";

const practiceTimeOptions = [5, 10, 15, 20, 30, 45, 60, 90, 120];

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
    allPartNumbers.length > 0 &&
    selectedParts.length === allPartNumbers.length;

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

  function selectAllParts() {
    launch.reset();
    setSelectedParts(allPartNumbers);
  }

  function clearAllParts() {
    launch.reset();
    setSelectedParts([]);
  }

  function switchTab(nextTab: "PRACTICE" | "EXAM") {
    if (nextTab === activeTab) return;
    launch.reset();
    setActiveTab(nextTab);
  }

  const practiceDisabled =
    blocked ||
    launch.pending ||
    (canPickParts && selectedParts.length === 0);

  return (
    <section
      className="glass-card toeic-mode-card"
      aria-label="Chọn hình thức làm bài"
    >
      <div
        className="toeic-tabs"
        role="tablist"
        aria-label="Chế độ làm bài TOEIC"
      >
        <button
          id="tab-practice"
          type="button"
          role="tab"
          aria-selected={effectiveTab === "PRACTICE"}
          aria-controls="panel-practice"
          className="toeic-tab"
          onClick={() => switchTab("PRACTICE")}
        >
          Luyện tập
        </button>
        {supportsExam && (
          <button
            id="tab-exam"
            type="button"
            role="tab"
            aria-selected={effectiveTab === "EXAM"}
            aria-controls="panel-exam"
            className="toeic-tab"
            onClick={() => switchTab("EXAM")}
          >
            Làm full test
          </button>
        )}
      </div>

      {availabilityChecking && (
        <p role="status" className="practice-notice">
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
      {!availabilityChecking && !availabilityError && blocked && availability && (
        <p role="status" className="practice-notice">
          Bộ đề tạm chưa sẵn sàng ({availability.status}).
        </p>
      )}

      {effectiveTab === "PRACTICE" ? (
        <div
          id="panel-practice"
          role="tabpanel"
          aria-labelledby="tab-practice"
          className="toeic-tab-panel"
        >
          {data.partBreakdown.length > 0 && (
            <>
              <div className="toeic-parts-head">
                <h3>
                  {canPickParts
                    ? "Chọn phần thi muốn luyện"
                    : "Các phần thi trong bộ đề"}
                </h3>
                {canPickParts ? (
                  <div className="toeic-parts-actions">
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      disabled={allSelected}
                      onClick={selectAllParts}
                    >
                      Chọn tất cả
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      disabled={selectedParts.length === 0}
                      onClick={clearAllParts}
                    >
                      Bỏ chọn
                    </button>
                  </div>
                ) : (
                  <span className="toeic-empty-note">
                    Bộ đề này luyện toàn bộ phần thi
                  </span>
                )}
              </div>

              <ul className="toeic-parts-list">
                {data.partBreakdown.map((part) => {
                  const checked = selectedParts.includes(part.partNumber);
                  const partInfo = (
                    <div className="toeic-part-info">
                      <strong>
                        Part {part.partNumber} · {part.title}
                      </strong>
                      <span className="toeic-part-meta">
                        {part.questionCount === null
                          ? "Số câu được chọn khi bắt đầu"
                          : `${part.questionCount} câu`}
                        {part.groupCount ? ` · ${part.groupCount} nhóm` : ""}
                      </span>
                      {part.description && (
                        <p className="toeic-part-desc">{part.description}</p>
                      )}
                    </div>
                  );
                  return (
                    <li key={part.partNumber}>
                      {canPickParts ? (
                        <label
                          className={`toeic-part-item ${checked ? "checked" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePart(part.partNumber)}
                          />
                          {partInfo}
                        </label>
                      ) : (
                        <div className="toeic-part-item readonly">
                          {partInfo}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="toeic-time-control">
            <label htmlFor="toeic-time-limit">
              Giới hạn thời gian (Để trống để làm không giới hạn)
            </label>
            <select
              id="toeic-time-limit"
              className="toeic-time-select"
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

          <div className="study-actions">
            <button
              type="button"
              className="btn-primary"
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
            </button>
          </div>
        </div>
      ) : (
        <div
          id="panel-exam"
          role="tabpanel"
          aria-labelledby="tab-exam"
          className="toeic-tab-panel"
        >
          <div className="toeic-exam-notice">
            <p>
              Sẵn sàng để bắt đầu làm full test? Để đạt được kết quả chính xác
              nhất, bạn hãy dành trọn {examMinutes} phút cho bài thi này.
            </p>
            <ul>
              <li>
                Bao gồm toàn bộ các phần của bộ đề theo đúng cấu trúc đề thi.
              </li>
              <li>
                Đồng hồ đếm ngược {examMinutes} phút và tự động nộp bài khi hết
                giờ.
              </li>
              <li>
                Đáp án, giải thích và bản chép lời chi tiết được mở sau khi nộp
                bài.
              </li>
            </ul>
          </div>

          <div className="study-actions">
            <button
              type="button"
              className="btn-primary"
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
            </button>
          </div>
        </div>
      )}

      {launch.failure && (
        <ErrorState variant="inline" message={launch.failure} />
      )}
    </section>
  );
}

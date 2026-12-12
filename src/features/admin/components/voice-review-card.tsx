"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, RotateCcw, Volume2 } from "lucide-react";
import { AuthenticatedAudioPlayer } from "@/components/authenticated-audio-player";
import { isRecord } from "@/lib/api-validation";
import { apiErrorMessage, requestJson } from "@/lib/http";
import {
  gradeAdminVoiceReview,
  type AdminVoiceStatus,
  type AdminVoiceSubmissionView,
  type VoiceGradeDecision,
} from "../lib/admin-voice-client";

const STATUS_LABELS: Record<AdminVoiceStatus, string> = {
  PENDING: "Chờ chấm",
  PASS: "Đạt",
  NEEDS_PRACTICE: "Cần luyện lại",
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function StandardWordAudioButton({
  audioUrl,
  lemma,
}: {
  audioUrl: string;
  lemma: string;
}) {
  const [loading, setLoading] = useState(false);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, [audioUrl]);

  async function loadStandardAudio() {
    if (loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    const parsedTicket = new URL(audioUrl, "https://masterenglish.local");
    if (!parsedTicket.pathname.startsWith("/api/")) {
      setLoading(false);
      setError("Đường dẫn âm thanh không hợp lệ.");
      return;
    }
    const ticketPathname = parsedTicket.pathname.endsWith("/ticket")
      ? parsedTicket.pathname
      : `${parsedTicket.pathname}/ticket`;
    const ticketPath = `${ticketPathname}${parsedTicket.search}`;
    const res = await requestJson<{ url: string }>(ticketPath, {
      signal: controller.signal,
      validate: (d) => isRecord(d) && typeof d.url === "string",
    });
    if (controller.signal.aborted) return;
    setLoading(false);
    if (!res.ok) {
      setError(apiErrorMessage(res));
      return;
    }
    try {
      const parsed = new URL(res.data.url);
      if (parsed.protocol !== "https:") throw new Error("Invalid protocol");
      setSignedUrl(parsed.toString());
    } catch {
      setError("Không thể mở âm thanh chuẩn.");
    }
  }

  return (
    <div>
      {!signedUrl ? (
        <button
          type="button"
          className="button button-light btn-sm"
          disabled={loading}
          aria-label={`Nghe phát âm chuẩn từ ${lemma}`}
          onClick={() => void loadStandardAudio()}
        >
          {loading ? (
            <Loader2 size={15} className="spin" aria-hidden="true" />
          ) : (
            <Volume2 size={15} aria-hidden="true" />
          )}
          {loading ? "Đang tải..." : "Nghe phát âm chuẩn"}
        </button>
      ) : (
        <audio controls autoPlay src={signedUrl} preload="none" />
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function VoiceReviewCard({
  item,
  onGraded,
}: {
  item: AdminVoiceSubmissionView;
  onGraded: (updated: AdminVoiceSubmissionView) => void;
}) {
  const [decision, setDecision] = useState<VoiceGradeDecision>(
    item.status === "NEEDS_PRACTICE" ? "NEEDS_PRACTICE" : "PASS"
  );
  const [note, setNote] = useState(item.feedbackNote ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  async function submitGrade() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);
    const res = await gradeAdminVoiceReview(item.id, {
      decision,
      feedbackNote: note,
      expectedUpdatedAt: item.updatedAt,
    });
    setSaving(false);
    if (!res.success) {
      setSaveError(res.error.message);
      return;
    }
    setSavedNotice("Đã lưu kết quả chấm.");
    onGraded(res.data);
  }

  return (
    <article className="admin-voice-card">
      <div className="admin-voice-card-head">
        <div>
          <strong lang="en" className="admin-voice-word">
            {item.lemma || "Từ vựng"}
          </strong>
          {item.ipa && <span className="admin-card-note"> {item.ipa}</span>}
          <p className="admin-card-note">
            Học viên:{" "}
            <strong>
              {item.learnerDisplayName || item.learnerEmail || item.userId}
            </strong>
            {item.learnerEmail ? ` (${item.learnerEmail})` : ""} ·{" "}
            {(item.durationMs / 1000).toFixed(1)}s · Nộp lúc{" "}
            {formatTime(item.createdAt)}
          </p>
        </div>
        <span className="admin-voice-badge" data-status={item.status}>
          {STATUS_LABELS[item.status]}
        </span>
      </div>

      <div className="admin-voice-players">
        <div>
          <span className="admin-voice-player-label">Voice học viên</span>
          <AuthenticatedAudioPlayer
            audioPath={item.voiceAudioUrl}
            label="Nghe voice học viên"
          />
        </div>
        <div>
          <span className="admin-voice-player-label">Phát âm chuẩn</span>
          {item.standardAudioUrl ? (
            <StandardWordAudioButton
              audioUrl={item.standardAudioUrl}
              lemma={item.lemma || "từ vựng"}
            />
          ) : (
            <span className="admin-card-note">Chưa có audio chuẩn</span>
          )}
        </div>
      </div>

      <div className="admin-voice-grade-form">
        <div className="admin-voice-decisions">
          <button
            type="button"
            className={
              decision === "PASS" ? "btn-lime btn-sm" : "btn-ghost btn-sm"
            }
            onClick={() => setDecision("PASS")}
          >
            <Check size={15} aria-hidden="true" />
            Đạt
          </button>
          <button
            type="button"
            className={
              decision === "NEEDS_PRACTICE"
                ? "btn-primary btn-sm"
                : "btn-ghost btn-sm"
            }
            onClick={() => setDecision("NEEDS_PRACTICE")}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Cần luyện lại
          </button>
        </div>

        <textarea
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ghi chú ngắn cho học viên (tùy chọn, tối đa 500 ký tự)..."
          aria-label="Ghi chú cho học viên"
        />

        <div className="admin-voice-submit-row">
          <button
            type="button"
            className="btn-primary btn-sm"
            disabled={saving}
            onClick={() => void submitGrade()}
          >
            {saving ? "Đang lưu..." : "Lưu kết quả"}
          </button>
          {item.reviewedAt && (
            <span className="admin-card-note">
              Chấm lần cuối: {formatTime(item.reviewedAt)}
              {item.reviewerEmail ? ` bởi ${item.reviewerEmail}` : ""}
            </span>
          )}
        </div>

        {savedNotice && (
          <p role="status" className="admin-card-note">
            {savedNotice}
          </p>
        )}
        {saveError && (
          <p role="alert" className="field-error">
            {saveError}
          </p>
        )}
      </div>
    </article>
  );
}

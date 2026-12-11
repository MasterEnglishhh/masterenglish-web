"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FileUp, PlusCircle, Trash2 } from "lucide-react";
import {
  buildGroupData,
  buildQuestionData,
  groupError,
  questionError,
} from "../lib/content-payloads";
import {
  IMPORT_TRACKS,
  type ImportTrack,
} from "./import-ui-helpers";
import { DraftField } from "../components/content/draft-field";
import { MediaUploadCountContext } from "../components/content/media-upload-count";
import {
  emptyQuestion,
  emptyQuestionGroup,
  QuestionDraftFields,
  QuestionGroupDraftFields,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../components/content/practice-draft-fields";
import { SourceSelect } from "../components/content/source-select";
import { TopicSelect } from "../components/content/topic-select";

type InputMode = "FILE" | "FORM";
const MAX_BYTES = 5 * 1024 * 1024;

interface ImportPrepPanelProps {
  busy: boolean;
  onCreateJob: (input: {
    file: File | Blob;
    filename: string;
    module: "VOCABULARY" | "QUESTION_BANK";
    namespace: string;
    sourceId?: string;
    defaultTopicId?: string;
  }) => Promise<boolean>;
}

export function ImportPrepPanel({ busy, onCreateJob }: ImportPrepPanelProps) {
  const [track, setTrack] = useState<ImportTrack>("GRAMMAR");
  const [mode, setMode] = useState<InputMode>("FILE");
  const [sourceId, setSourceId] = useState("");
  const [defaultTopicId, setDefaultTopicId] = useState("");
  const [namespace, setNamespace] = useState("default");
  const [pendingUploads, setPendingUploads] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [qDraft, setQDraft] = useState<QuestionDraft>({
    ...emptyQuestion,
    category: "GRAMMAR",
    partNumber: "",
  });
  const [gDraft, setGDraft] = useState<QuestionGroupDraft>({
    ...emptyQuestionGroup,
    partNumber: 7,
  });
  const [queuedItems, setQueuedItems] = useState<{ label: string; payload: Record<string, unknown> }[]>([]);

  const cfg = IMPORT_TRACKS[track];
  const activeMode: InputMode = cfg.supportsForm ? mode : "FILE";

  function switchTrack(next: ImportTrack) {
    if (next === track) return;
    if (
      queuedItems.length > 0 &&
      !window.confirm("Đổi loại học liệu sẽ xóa danh sách câu đang chờ gửi. Bạn có chắc muốn chuyển?")
    ) {
      return;
    }
    setTrack(next);
    setLocalError(null);
    setFile(null);
    setQueuedItems([]);
    if (next !== "GRAMMAR") {
      setDefaultTopicId("");
    }
    setQDraft({
      ...emptyQuestion,
      category: next === "GRAMMAR" ? "GRAMMAR" : "TOEIC",
      partNumber: next === "TOEIC_P5" ? "5" : "",
    });
    setGDraft({ ...emptyQuestionGroup, partNumber: 7 });
  }

  function buildFormItem(): { label: string; payload: Record<string, unknown> } | null {
    if (track === "TOEIC_P7") {
      const err = groupError(gDraft);
      if (err) {
        setLocalError(err);
        return null;
      }
      const key = `p7-${Date.now().toString(36)}-${queuedItems.length + 1}`;
      return {
        label: gDraft.title.trim(),
        payload: {
          type: "QUESTION_GROUP",
          external_key: key,
          ...buildGroupData(gDraft),
        },
      };
    }
    const err = questionError(qDraft);
    if (err) {
      setLocalError(err);
      return null;
    }
    const prefix = track === "GRAMMAR" ? "gram" : "p5";
    const key = `${prefix}-${Date.now().toString(36)}-${queuedItems.length + 1}`;
    return {
      label: qDraft.prompt.trim().slice(0, 80),
      payload: {
        type: "QUESTION",
        external_key: key,
        ...buildQuestionData(qDraft),
      },
    };
  }

  function handleQueueItem() {
    if (pendingUploads > 0) return;
    setLocalError(null);
    const built = buildFormItem();
    if (!built) return;
    setQueuedItems((prev) => [...prev, built]);
    if (track === "TOEIC_P7") setGDraft({ ...emptyQuestionGroup, partNumber: 7 });
    else setQDraft({ ...emptyQuestion, category: track === "GRAMMAR" ? "GRAMMAR" : "TOEIC", partNumber: track === "TOEIC_P5" ? "5" : "" });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pendingUploads > 0) return;
    setLocalError(null);

    if (activeMode === "FILE") {
      if (!file) return setLocalError("Vui lòng chọn tệp dữ liệu.");
      if (file.size > MAX_BYTES) return setLocalError("Kích thước tệp vượt quá giới hạn 5 MiB.");
      await onCreateJob({
        file,
        filename: file.name,
        module: cfg.module,
        namespace,
        sourceId: sourceId || undefined,
        defaultTopicId: track === "GRAMMAR" && defaultTopicId ? defaultTopicId : undefined,
      });
      return;
    }

    const items = [...queuedItems];
    const hasCurrentDraft =
      track === "TOEIC_P7" ? Boolean(gDraft.title.trim()) : Boolean(qDraft.prompt.trim());
    if (items.length === 0 || hasCurrentDraft) {
      const current = buildFormItem();
      if (!current) return;
      items.push(current);
    }
    if (!sourceId) {
      return setLocalError("Vui lòng chọn Nguồn trích dẫn ở Bước 1 trước khi gửi kiểm tra.");
    }
    const json = JSON.stringify({
      schema_version: 1,
      items: items.map((entry) => entry.payload),
    });
    const blob = new Blob([json], { type: "application/json" });
    const ok = await onCreateJob({
      file: blob,
      filename: `${track.toLowerCase()}-soan-nhanh.json`,
      module: "QUESTION_BANK",
      namespace,
      sourceId,
      defaultTopicId: track === "GRAMMAR" && defaultTopicId ? defaultTopicId : undefined,
    });
    if (ok) {
      setQueuedItems([]);
      switchTrack(track);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card admin-form">
      <div className="admin-card-head">
        <div>
          <span className="admin-kicker">BƯỚC 1 · CHUẨN BỊ DỮ LIỆU</span>
          <h2>Chọn loại học liệu, nguồn trích dẫn &amp; đưa dữ liệu vào kiểm tra</h2>
        </div>
        <Link href="/admin/media" className="btn-ghost btn-sm">
          Mở Thư viện Media
        </Link>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Loại học liệu muốn nhập">
        {(Object.keys(IMPORT_TRACKS) as ImportTrack[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={track === key}
            className={track === key ? "btn-primary btn-sm" : "btn-ghost btn-sm"}
            onClick={() => switchTrack(key)}
          >
            {IMPORT_TRACKS[key].label}
          </button>
        ))}
      </div>

      <div className="admin-form-grid">
        <SourceSelect value={sourceId} onChange={setSourceId} />
        <DraftField label="Namespace">
          <input
            className="field-input"
            value={namespace}
            onChange={(e) => setNamespace(e.target.value)}
            placeholder="default"
          />
        </DraftField>
      </div>

      {track === "GRAMMAR" && (
        <>
          <TopicSelect
            label="Chủ điểm mặc định"
            value={defaultTopicId}
            onChange={setDefaultTopicId}
          />
          {(!sourceId || !defaultTopicId) && (
            <p role="status" className="admin-modal-note">
              Lưu ý: Tệp thiếu nguồn hoặc chủ điểm vẫn chạy được Dry-run và tạo bản nháp, nhưng sẽ cần bổ sung trước khi xuất bản.
            </p>
          )}
        </>
      )}

      <div className="admin-preview-meta">
        <strong>QUY TẮC &amp; TỆP MẪU CHO {cfg.label.toUpperCase()}</strong>
        <ul className="admin-import-rules">
          {cfg.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        {cfg.templates.length > 0 && (
          <div className="admin-tabs">
            {cfg.templates.map((tpl) => (
              <a key={tpl.href} href={tpl.href} download className="btn-ghost btn-sm">
                {tpl.label}
              </a>
            ))}
          </div>
        )}
      </div>

      {cfg.supportsForm && (
        <div className="admin-tabs" aria-label="Cách đưa dữ liệu vào">
          <button
            type="button"
            className={activeMode === "FILE" ? "btn-lime btn-sm" : "btn-ghost btn-sm"}
            onClick={() => {
              setMode("FILE");
              setLocalError(null);
            }}
          >
            Tải tệp
          </button>
          <button
            type="button"
            className={activeMode === "FORM" ? "btn-lime btn-sm" : "btn-ghost btn-sm"}
            onClick={() => {
              setMode("FORM");
              setLocalError(null);
            }}
          >
            Soạn nhanh bằng biểu mẫu
          </button>
        </div>
      )}

      {localError && (
        <div role="alert" className="admin-alert">
          {localError}
        </div>
      )}

      {activeMode === "FILE" ? (
        <DraftField label={`Chọn tệp ${cfg.label} *`}>
          <input
            key={track}
            type="file"
            accept={cfg.accept}
            className="field-input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </DraftField>
      ) : (
        <div className="admin-import-inline-form">
          <MediaUploadCountContext.Provider value={setPendingUploads}>
            {track === "TOEIC_P7" ? (
              <QuestionGroupDraftFields
                value={gDraft}
                onChange={(patch) => setGDraft((prev) => ({ ...prev, ...patch }))}
              />
            ) : (
              <QuestionDraftFields
                value={qDraft}
                onChange={(patch) => setQDraft((prev) => ({ ...prev, ...patch }))}
              />
            )}
          </MediaUploadCountContext.Provider>
          <div className="admin-tabs">
            <button type="button" className="btn-ghost btn-sm" disabled={busy || pendingUploads > 0} onClick={handleQueueItem}>
              <PlusCircle size={14} aria-hidden="true" /> Thêm vào danh sách đợt nhập · {queuedItems.length}
            </button>
          </div>
          {queuedItems.length > 0 && (
            <ul className="admin-sense-list">
              {queuedItems.map((item, idx) => (
                <li key={idx}>
                  <span>
                    #{idx + 1}: {item.label}
                  </span>
                  <button
                    type="button"
                    className="btn-danger-soft btn-sm"
                    onClick={() => setQueuedItems((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Xóa mục ${idx + 1}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="admin-form-actions">
        <button type="submit" disabled={busy || pendingUploads > 0} className="btn-lime btn-sm">
          <FileUp size={14} aria-hidden="true" /> Kiểm tra dữ liệu
        </button>
      </div>
    </form>
  );
}

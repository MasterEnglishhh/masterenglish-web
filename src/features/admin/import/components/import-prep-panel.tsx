"use client";

import Link from "next/link";
import { FileUp, PlusCircle, Trash2 } from "lucide-react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { DraftField } from "../../content/drafts/editor/draft-field";
import { MediaUploadCountContext } from "../../content/pickers/media-upload-count";
import {
  QuestionDraftFields,
  QuestionGroupDraftFields,
} from "../../content/drafts/practice/practice-draft-fields";
import { SourceSelect } from "../../content/pickers/source-select";
import { TopicSelect } from "../../content/pickers/topic-select";
import { IMPORT_TRACKS, type ImportTrack } from "../import-ui-helpers";
import {
  useImportPrep,
  type CreateImportJobInput,
} from "../hooks/use-import-prep";

interface ImportPrepPanelProps {
  busy: boolean;
  onCreateJob: (input: CreateImportJobInput) => Promise<boolean>;
}

export function ImportPrepPanel({ busy, onCreateJob }: ImportPrepPanelProps) {
  const prep = useImportPrep(onCreateJob);

  return (
    <form
      onSubmit={prep.handleSubmit}
      className="glass-card rounded-card-lg min-w-0 space-y-5 overflow-hidden p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-indigo-deep text-xs font-extrabold tracking-[0.14em] uppercase">
            BƯỚC 1 · CHUẨN BỊ DỮ LIỆU
          </span>
          <h2 className="font-display text-ink mt-1 text-xl font-extrabold">
            Chọn loại học liệu, nguồn trích dẫn &amp; đưa dữ liệu vào kiểm tra
          </h2>
        </div>
        <Link
          href="/admin/media"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Mở Thư viện Media
        </Link>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Loại học liệu muốn nhập"
      >
        {(Object.keys(IMPORT_TRACKS) as ImportTrack[]).map((key) => (
          <Button
            key={key}
            role="tab"
            aria-selected={prep.track === key}
            variant={prep.track === key ? "primary" : "ghost"}
            size="sm"
            onClick={() => prep.switchTrack(key)}
          >
            {IMPORT_TRACKS[key].label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SourceSelect value={prep.sourceId} onChange={prep.setSourceId} />
        <DraftField label="Namespace">
          <input
            className="rounded-card-sm border-border-subtle text-ink focus:border-indigo h-11 w-full border bg-white px-3.5 text-sm focus:outline-none"
            value={prep.namespace}
            onChange={(e) => prep.setNamespace(e.target.value)}
            placeholder="default"
          />
        </DraftField>
      </div>

      {prep.track === "GRAMMAR" && (
        <>
          <TopicSelect
            label="Chủ điểm mặc định"
            value={prep.defaultTopicId}
            onChange={prep.setDefaultTopicId}
          />
          {(!prep.sourceId || !prep.defaultTopicId) && (
            <p role="status" className="text-text-muted text-xs">
              Lưu ý: Tệp thiếu nguồn hoặc chủ điểm vẫn chạy được Dry-run và tạo
              bản nháp, nhưng sẽ cần bổ sung trước khi xuất bản.
            </p>
          )}
        </>
      )}

      <div className="rounded-card-sm border-border-subtle bg-lavender/20 space-y-2 border p-4 text-xs">
        <strong className="text-ink">
          QUY TẮC &amp; TỆP MẪU CHO {prep.cfg.label.toUpperCase()}
        </strong>
        <ul className="text-text-muted list-disc space-y-1 pl-4">
          {prep.cfg.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        {prep.cfg.templates.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {prep.cfg.templates.map((tpl) => (
              <a
                key={tpl.href}
                href={tpl.href}
                download
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                {tpl.label}
              </a>
            ))}
          </div>
        )}
      </div>

      {prep.cfg.supportsForm && (
        <div className="flex flex-wrap gap-2" aria-label="Cách đưa dữ liệu vào">
          <Button
            variant={prep.activeMode === "FILE" ? "lime" : "ghost"}
            size="sm"
            onClick={() => {
              prep.setMode("FILE");
              prep.setLocalError(null);
            }}
          >
            Tải tệp
          </Button>
          <Button
            variant={prep.activeMode === "FORM" ? "lime" : "ghost"}
            size="sm"
            onClick={() => {
              prep.setMode("FORM");
              prep.setLocalError(null);
            }}
          >
            Soạn nhanh bằng biểu mẫu
          </Button>
        </div>
      )}

      {prep.localError && (
        <ErrorState variant="inline" message={prep.localError} />
      )}

      {prep.activeMode === "FILE" ? (
        <DraftField label={`Chọn tệp ${prep.cfg.label} *`}>
          <input
            key={prep.track}
            type="file"
            accept={prep.cfg.accept}
            className="rounded-card-sm border-border-subtle text-ink w-full border bg-white p-2.5 text-sm"
            onChange={(e) => prep.setFile(e.target.files?.[0] ?? null)}
          />
        </DraftField>
      ) : (
        <div className="space-y-4">
          <MediaUploadCountContext.Provider value={prep.setPendingUploads}>
            {prep.track === "TOEIC_P7" ? (
              <QuestionGroupDraftFields
                value={prep.gDraft}
                onChange={(patch) =>
                  prep.setGDraft((prev) => ({ ...prev, ...patch }))
                }
              />
            ) : (
              <QuestionDraftFields
                value={prep.qDraft}
                onChange={(patch) =>
                  prep.setQDraft((prev) => ({ ...prev, ...patch }))
                }
              />
            )}
          </MediaUploadCountContext.Provider>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={busy || prep.pendingUploads > 0}
              onClick={prep.handleQueueItem}
            >
              <PlusCircle size={14} aria-hidden="true" /> Thêm vào danh sách đợt
              nhập · {prep.queuedItems.length}
            </Button>
          </div>
          {prep.queuedItems.length > 0 && (
            <ul className="space-y-2">
              {prep.queuedItems.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-card-sm border-border-subtle flex items-center justify-between gap-2 border bg-white px-3 py-2 text-sm"
                >
                  <span className="truncate">
                    #{idx + 1}: {item.label}
                  </span>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => prep.removeQueuedItem(idx)}
                    aria-label={`Xóa mục ${idx + 1}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="lime"
          size="sm"
          disabled={busy || prep.pendingUploads > 0}
        >
          <FileUp size={14} aria-hidden="true" /> Kiểm tra dữ liệu
        </Button>
      </div>
    </form>
  );
}

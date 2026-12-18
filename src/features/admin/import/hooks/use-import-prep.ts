"use client";

import { useState, type FormEvent } from "react";
import {
  buildGroupData,
  buildQuestionData,
  emptyQuestion,
  emptyQuestionGroup,
  groupError,
  questionError,
  type QuestionDraft,
  type QuestionGroupDraft,
} from "../../content/model/content-payloads.model";
import { IMPORT_TRACKS, type ImportTrack } from "../import-ui-helpers";

type InputMode = "FILE" | "FORM";
const MAX_BYTES = 5 * 1024 * 1024;

export interface CreateImportJobInput {
  file: File | Blob;
  filename: string;
  module: "VOCABULARY" | "QUESTION_BANK";
  namespace: string;
  sourceId?: string;
  defaultTopicId?: string;
}

export function useImportPrep(
  onCreateJob: (input: CreateImportJobInput) => Promise<boolean>
) {
  const [track, setTrack] = useState<ImportTrack>("GRAMMAR");
  const [mode, setMode] = useState<InputMode>("FILE");
  const [sourceId, setSourceId] = useState("");
  const [defaultTopicId, setDefaultTopicId] = useState("");
  const [namespace, setNamespace] = useState("default");
  const [pendingUploads, setPendingUploads] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [qDraft, setQDraft] = useState<QuestionDraft>({
    ...emptyQuestion(),
    category: "GRAMMAR",
    partNumber: "",
  });
  const [gDraft, setGDraft] = useState<QuestionGroupDraft>({
    ...emptyQuestionGroup(),
    partNumber: 7,
  });
  const [queuedItems, setQueuedItems] = useState<
    { label: string; payload: Record<string, unknown> }[]
  >([]);

  const cfg = IMPORT_TRACKS[track];
  const activeMode: InputMode = cfg.supportsForm ? mode : "FILE";

  function switchTrack(next: ImportTrack) {
    if (next === track) return;
    if (
      queuedItems.length > 0 &&
      !window.confirm(
        "Đổi loại học liệu sẽ xóa danh sách câu đang chờ gửi. Bạn có chắc muốn chuyển?"
      )
    ) {
      return;
    }
    setTrack(next);
    setLocalError(null);
    setFile(null);
    setQueuedItems([]);
    if (next !== "GRAMMAR") setDefaultTopicId("");
    setQDraft({
      ...emptyQuestion(),
      category: next === "GRAMMAR" ? "GRAMMAR" : "TOEIC",
      partNumber: next === "TOEIC_P5" ? "5" : "",
    });
    setGDraft({ ...emptyQuestionGroup(), partNumber: 7 });
  }

  function buildFormItem(): {
    label: string;
    payload: Record<string, unknown>;
  } | null {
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
    if (track === "TOEIC_P7")
      setGDraft({ ...emptyQuestionGroup(), partNumber: 7 });
    else {
      setQDraft({
        ...emptyQuestion(),
        category: track === "GRAMMAR" ? "GRAMMAR" : "TOEIC",
        partNumber: track === "TOEIC_P5" ? "5" : "",
      });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pendingUploads > 0) return;
    setLocalError(null);

    if (activeMode === "FILE") {
      if (!file) return setLocalError("Vui lòng chọn tệp dữ liệu.");
      if (file.size > MAX_BYTES) {
        return setLocalError("Kích thước tệp vượt quá giới hạn 5 MiB.");
      }
      await onCreateJob({
        file,
        filename: file.name,
        module: cfg.module,
        namespace,
        sourceId: sourceId || undefined,
        defaultTopicId:
          track === "GRAMMAR" && defaultTopicId ? defaultTopicId : undefined,
      });
      return;
    }

    const items = [...queuedItems];
    const hasCurrentDraft =
      track === "TOEIC_P7"
        ? Boolean(gDraft.title.trim())
        : Boolean(qDraft.prompt.trim());
    if (items.length === 0 || hasCurrentDraft) {
      const current = buildFormItem();
      if (!current) return;
      items.push(current);
    }
    if (!sourceId) {
      return setLocalError(
        "Vui lòng chọn Nguồn trích dẫn ở Bước 1 trước khi gửi kiểm tra."
      );
    }
    const json = JSON.stringify({
      schema_version: 1,
      items: items.map((entry) => entry.payload),
    });
    const ok = await onCreateJob({
      file: new Blob([json], { type: "application/json" }),
      filename: `${track.toLowerCase()}-soan-nhanh.json`,
      module: "QUESTION_BANK",
      namespace,
      sourceId,
      defaultTopicId:
        track === "GRAMMAR" && defaultTopicId ? defaultTopicId : undefined,
    });
    if (ok) {
      setQueuedItems([]);
      switchTrack(track);
    }
  }

  return {
    track,
    cfg,
    activeMode,
    setMode,
    sourceId,
    setSourceId,
    defaultTopicId,
    setDefaultTopicId,
    namespace,
    setNamespace,
    pendingUploads,
    setPendingUploads,
    setFile,
    localError,
    setLocalError,
    qDraft,
    setQDraft,
    gDraft,
    setGDraft,
    queuedItems,
    removeQueuedItem: (idx: number) =>
      setQueuedItems((prev) => prev.filter((_, i) => i !== idx)),
    switchTrack,
    handleQueueItem,
    handleSubmit,
  };
}

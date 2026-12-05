"use client";

import { useRef, useState, type FormEvent } from "react";
import { uploadWordAudio } from "../../lib/admin-client";
import { ContentSourceField } from "./content-source-field";

const MAX_MP3_BYTES = 900 * 1024;

export function WordAudioUpload({ revisionId }: { revisionId: string }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [sourceId, setSourceId] = useState("");
  const [locale, setLocale] = useState("en-GB");
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  function chooseFile(input: HTMLInputElement) {
    const selected = input.files?.[0];
    setFile(null);
    setFeedback(null);
    if (!selected) return;
    const message =
      !selected.name.toLowerCase().endsWith(".mp3") || selected.size === 0
        ? "Hãy chọn file MP3 có dữ liệu."
        : selected.size > MAX_MP3_BYTES
          ? "File MP3 tối đa 900 KiB."
          : null;
    if (message) {
      setFeedback({ error: true, message });
      input.value = "";
      return;
    }
    setFile(selected);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !sourceId || pending) return;
    setPending(true);
    setFeedback(null);
    const result = await uploadWordAudio(revisionId, file, sourceId, locale);
    setPending(false);
    if (!result.success) {
      setFeedback({
        error: true,
        message: result.error.status === 413 ? "File MP3 tối đa 900 KiB." : result.error.message,
      });
      return;
    }

    setFeedback({ error: false, message: `Đã gắn MP3 ${result.data.locale} vào phiên bản này.` });
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <form className="admin-source-field" onSubmit={submit}>
      <div className="admin-form-field">
        <label htmlFor="admin-mp3-file">File MP3</label>
        <input ref={fileInput} id="admin-mp3-file" type="file" accept=".mp3,audio/mpeg" aria-describedby="admin-mp3-limits"
          onChange={(event) => chooseFile(event.currentTarget)} disabled={pending} />
        <small id="admin-mp3-limits">Tối đa 900 KiB và 30 giây. Mỗi giọng có một file trên mỗi phiên bản.</small>
      </div>
      <label className="admin-form-field">
        Giọng phát âm
        <select className="admin-select" value={locale} disabled={pending} onChange={(event) => setLocale(event.target.value)}>
          <option value="en-GB">Anh–Anh</option>
          <option value="en-US">Anh–Mỹ</option>
        </select>
      </label>
      <ContentSourceField value={sourceId} onChange={setSourceId} />
      {feedback && <p className={feedback.error ? "admin-error" : undefined} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
      <button className="btn-3d-lime btn-sm" type="submit" disabled={!file || !sourceId || pending}>
        {pending ? "Đang tải MP3…" : "Tải lên MP3"}
      </button>
    </form>
  );
}

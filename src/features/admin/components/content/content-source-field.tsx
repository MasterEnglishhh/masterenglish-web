"use client";

import { useEffect, useState } from "react";
import {
  createContentSource,
  fetchContentSources,
  type ContentSourceDto,
} from "../../lib/admin-client";

export function ContentSourceField({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const [sources, setSources] = useState<ContentSourceDto[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ContentSourceDto>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [permission, setPermission] = useState("");
  const [type, setType] = useState<"SELF_AUTHORED" | "EXTERNAL">("SELF_AUTHORED");
  const [url, setUrl] = useState("");

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await fetchContentSources(search, 0, 100);
      if (!current) return;
      setLoading(false);
      if (result.success) {
        setSources(result.data.items.filter((source) => source.status === "ACTIVE"));
        setError(null);
      } else {
        setSources([]);
        setError(result.error.message);
      }
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search]);

  async function saveSource() {
    if (saving) return;
    if (!title.trim() || !permission.trim()) {
      setError("Nhập tên nguồn và quyền sử dụng.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await createContentSource({
      title: title.trim(),
      sourceType: type,
      permissionNote: permission.trim(),
      sourceUrl: type === "EXTERNAL" ? url.trim() || undefined : undefined,
    });
    setSaving(false);
    if (!result.success) {
      setError(result.error.message);
      return;
    }
    setSelected(result.data);
    onChange(result.data.id);
    setTitle("");
    setPermission("");
    setUrl("");
  }

  const options =
    selected && !sources.some((source) => source.id === selected.id)
      ? [selected, ...sources]
      : sources;

  return (
    <fieldset className="admin-source-field">
      <legend>Nguồn học liệu</legend>
      <label className="admin-form-field">
        Tìm nguồn theo tên
        <input className="admin-search-input" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <label className="admin-form-field">
        Nguồn có quyền sử dụng
        <select className="admin-select" required value={value} onChange={(event) => {
          const id = event.target.value;
          setSelected(options.find((source) => source.id === id));
          onChange(id);
        }}>
          <option value="">{loading ? "Đang tải nguồn…" : "Chọn nguồn"}</option>
          {options.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}
        </select>
      </label>
      <details>
        <summary>Thêm nguồn mới</summary>
        <label className="admin-form-field">
          Tên nguồn
          <input className="admin-search-input" maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="admin-form-field">
          Loại nguồn
          <select className="admin-select" value={type} onChange={(event) => setType(event.target.value === "EXTERNAL" ? "EXTERNAL" : "SELF_AUTHORED")}>
            <option value="SELF_AUTHORED">Tự biên soạn</option>
            <option value="EXTERNAL">Nguồn bên ngoài</option>
          </select>
        </label>
        {type === "EXTERNAL" && (
          <label className="admin-form-field">
            Địa chỉ nguồn
            <input className="admin-search-input" type="url" maxLength={2048} value={url} onChange={(event) => setUrl(event.target.value)} />
          </label>
        )}
        <label className="admin-form-field">
          Quyền sử dụng hoặc giấy phép
          <textarea className="admin-search-input" maxLength={4000} value={permission} onChange={(event) => setPermission(event.target.value)} />
        </label>
        <button type="button" className="btn-3d-outline btn-sm" disabled={saving} onClick={saveSource}>
          {saving ? "Đang lưu nguồn…" : "Lưu và chọn nguồn"}
        </button>
      </details>
      {error && <p role="alert" className="admin-error">{error}</p>}
    </fieldset>
  );
}

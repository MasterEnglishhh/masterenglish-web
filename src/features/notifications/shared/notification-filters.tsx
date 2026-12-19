"use client";

import { useState, type FormEvent } from "react";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/forms/checkbox";
import { Input } from "@/components/ui/forms/input";
import { findUserIdByEmail } from "./notifications.api";
import {
  deliveryChannels,
  deliveryStatuses,
  notificationTypes,
  type NotificationFilters,
  type ReminderRule,
} from "./notifications.model";

export const typeLabels: Record<string, string> = {
  REVIEW_DUE: "Đến hạn ôn tập",
  DAILY_GOAL: "Mục tiêu mỗi ngày",
  CONTENT_NEW: "Nội dung mới",
  SYSTEM: "Hệ thống",
  SECURITY: "Bảo mật",
};
export const statusLabels: Record<string, string> = {
  PENDING: "Đang chờ",
  PROCESSING: "Đang xử lý",
  SENT: "Đã gửi",
  FAILED: "Gửi thất bại",
};
export const channelLabels: Record<string, string> = {
  IN_APP: "Trong ứng dụng",
  EMAIL: "Email",
};

const SELECT_CLASS =
  "h-11 w-full min-w-0 rounded-card-sm border-[1.5px] border-border-subtle bg-white px-3.5 text-base sm:text-sm font-semibold text-ink focus:border-indigo focus:outline-none";

type Mode = "feed" | "learnerHistory" | "deliveries" | "adminHistory";

export function NotificationFiltersForm({
  mode,
  busy,
  rules = [],
  initialUserId,
  onApply,
}: {
  mode: Mode;
  busy: boolean;
  /** Chỉ dùng cho adminHistory. */
  rules?: ReminderRule[];
  /** Người dùng được chọn sẵn từ màn Người dùng. */
  initialUserId?: string;
  onApply: (filters: NotificationFilters) => void;
}) {
  const [draft, setDraft] = useState({
    type: "",
    status: "",
    channel: "",
    ruleCode: "",
    ruleId: "",
    userEmail: "",
    from: "",
    to: "",
    unreadOnly: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [pinnedUserId, setPinnedUserId] = useState(initialUserId);
  const [resolving, setResolving] = useState(false);

  const update = (key: string, value: string | boolean) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const submit = async (event: FormEvent, pinned = pinnedUserId ?? null) => {
    event.preventDefault();
    const from = draft.from ? new Date(draft.from) : null;
    const to = draft.to ? new Date(draft.to) : null;
    if (
      (from && !Number.isFinite(from.getTime())) ||
      (to && !Number.isFinite(to.getTime())) ||
      (from && to && from > to)
    ) {
      setError(
        "Khoảng thời gian không hợp lệ: thời điểm bắt đầu cần trước hoặc bằng kết thúc."
      );
      return;
    }
    setError(null);
    const { userEmail, ...fields } = draft;
    let userId = pinned ?? undefined;
    if (mode === "adminHistory" && userEmail.trim()) {
      setResolving(true);
      const found = await findUserIdByEmail(userEmail);
      setResolving(false);
      if (!found.ok) return setError(found.error.message);
      if (!found.data)
        return setError("Không tìm thấy tài khoản có email này.");
      userId = found.data;
      setPinnedUserId(undefined);
    }
    onApply({
      ...fields,
      userId,
      page: 0,
      from: from?.toISOString(),
      to: to?.toISOString(),
    });
  };

  const types =
    mode === "deliveries"
      ? notificationTypes
      : notificationTypes.filter((type) => type !== "SECURITY");

  return (
    <form
      className="glass-card rounded-card-lg mb-5 min-w-0 p-5 sm:p-6"
      onSubmit={(event) => submit(event)}
      noValidate
      aria-label="Bộ lọc thông báo"
    >
      <fieldset
        className="m-0 grid min-w-0 gap-4 border-0 p-0 disabled:opacity-70"
        disabled={busy || resolving}
      >
        <legend className="text-ink mb-1 text-sm font-extrabold">Bộ lọc</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
            Loại thông báo
            <select
              name="type"
              className={SELECT_CLASS}
              value={draft.type}
              onChange={(event) => update("type", event.target.value)}
            >
              <option value="">Tất cả loại</option>
              {types.map((type) => (
                <option key={type} value={type}>
                  {typeLabels[type]}
                </option>
              ))}
            </select>
          </label>
          {mode !== "feed" && (
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Trạng thái gửi
              <select
                name="status"
                className={SELECT_CLASS}
                value={draft.status}
                onChange={(event) => update("status", event.target.value)}
              >
                <option value="">Tất cả trạng thái</option>
                {deliveryStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mode === "deliveries" && (
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Kênh gửi
              <select
                name="channel"
                className={SELECT_CLASS}
                value={draft.channel}
                onChange={(event) => update("channel", event.target.value)}
              >
                <option value="">Tất cả kênh</option>
                {deliveryChannels.map((channel) => (
                  <option key={channel} value={channel}>
                    {channelLabels[channel]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mode === "learnerHistory" && (
            <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
              Mã quy tắc
              <Input
                name="ruleCode"
                value={draft.ruleCode}
                onChange={(event) => update("ruleCode", event.target.value)}
              />
            </label>
          )}
          {mode === "adminHistory" && (
            <>
              <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
                Email người dùng
                <Input
                  name="userEmail"
                  type="email"
                  value={draft.userEmail}
                  onChange={(event) => update("userEmail", event.target.value)}
                />
              </label>
              <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
                Quy tắc
                <select
                  name="ruleId"
                  className={SELECT_CLASS}
                  value={draft.ruleId}
                  onChange={(event) => update("ruleId", event.target.value)}
                >
                  <option value="">Tất cả quy tắc</option>
                  {rules.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {rule.code}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {mode !== "feed" && (
            <>
              <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
                Từ thời điểm
                <Input
                  name="from"
                  type="datetime-local"
                  value={draft.from}
                  onChange={(event) => update("from", event.target.value)}
                />
              </label>
              <label className="text-ink grid min-w-0 gap-2 text-sm font-bold">
                Đến thời điểm
                <Input
                  name="to"
                  type="datetime-local"
                  value={draft.to}
                  onChange={(event) => update("to", event.target.value)}
                />
              </label>
            </>
          )}
        </div>
        {mode === "feed" ? (
          <label className="text-ink flex min-h-11 items-center gap-3 text-sm font-bold">
            <Checkbox
              checked={draft.unreadOnly}
              onCheckedChange={(checked) =>
                update("unreadOnly", Boolean(checked))
              }
            />
            Chỉ thông báo chưa đọc
          </label>
        ) : (
          <small className="text-text-muted text-xs font-semibold">
            Thời điểm theo múi giờ trên thiết bị của bạn.
          </small>
        )}
        {pinnedUserId && (
          <p className="text-text-muted m-0 flex flex-wrap items-center gap-2 text-sm">
            <span>Đang lọc theo người dùng đã chọn.</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={(event) => {
                setPinnedUserId(undefined);
                window.history.replaceState(null, "", window.location.pathname);
                void submit(event, null);
              }}
            >
              Bỏ lọc người dùng
            </Button>
          </p>
        )}
        <div>
          <Button type="submit" variant="ghost">
            Áp dụng bộ lọc
          </Button>
        </div>
      </fieldset>
      {error && (
        <div className="mt-3">
          <ErrorState message={error} variant="inline" />
        </div>
      )}
    </form>
  );
}

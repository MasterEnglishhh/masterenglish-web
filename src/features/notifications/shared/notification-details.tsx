import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { normalizeNotificationTarget } from "./notification-target";
import { channelLabels, statusLabels } from "./notification-filters";
import type { DeliveryOutcome } from "./notifications.model";

export function NotificationTarget({
  targetUrl,
}: {
  targetUrl: string | null;
}) {
  if (!targetUrl) return null;
  const safe = normalizeNotificationTarget(targetUrl);
  if (!safe) return null;
  return (
    <Link
      href={safe}
      className={buttonVariants({ variant: "ghost", size: "sm" })}
    >
      Mở nội dung
    </Link>
  );
}

export function NotificationTime({ value }: { value: string }) {
  return (
    <time dateTime={value}>{new Date(value).toLocaleString("vi-VN")}</time>
  );
}

const OUTCOME_VARIANT: Record<
  string,
  "success" | "danger" | "warning" | "neutral"
> = {
  SENT: "success",
  FAILED: "danger",
  PROCESSING: "warning",
  PENDING: "neutral",
};

export function DeliveryOutcomes({
  deliveries,
}: {
  deliveries: DeliveryOutcome[];
}) {
  return deliveries.length === 0 ? (
    <p className="text-text-muted m-0 text-sm">
      Chưa có lần gửi nào được ghi nhận.
    </p>
  ) : (
    <ul className="my-4 grid list-none gap-3 p-0">
      {deliveries.map((delivery) => (
        <li
          key={delivery.channel}
          className="rounded-card-sm border-border-subtle grid gap-1.5 border bg-white/80 p-3 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-ink font-extrabold">
              {channelLabels[delivery.channel]}
            </strong>
            <Badge variant={OUTCOME_VARIANT[delivery.status] ?? "neutral"}>
              {statusLabels[delivery.status]}
            </Badge>
          </div>
          <span className="text-text-muted text-xs font-semibold">
            {delivery.attemptCount} lần thử
            {delivery.lastFailureCode
              ? ` · Mã lỗi: ${delivery.lastFailureCode}`
              : ""}
          </span>
          {delivery.sentAt && (
            <span className="text-text-muted text-xs font-semibold">
              Gửi lúc <NotificationTime value={delivery.sentAt} />
            </span>
          )}
          {delivery.finishedAt && (
            <span className="text-text-muted text-xs font-semibold">
              Kết thúc lúc <NotificationTime value={delivery.finishedAt} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

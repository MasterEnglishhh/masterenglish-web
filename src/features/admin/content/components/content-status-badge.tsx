import { Badge } from "@/components/ui/badge";
import {
  CONTENT_STATUS_META,
  REVISION_STATUS_LABELS,
} from "../../shared/labels.model";
import type { ContentRevisionStatus } from "../model/content.model";

export function ContentStatusBadge({
  status,
}: {
  status: ContentRevisionStatus;
}) {
  const meta = CONTENT_STATUS_META[status];
  const label = REVISION_STATUS_LABELS[status] ?? meta?.label ?? status;
  return <Badge variant={meta?.badgeVariant ?? "neutral"}>{label}</Badge>;
}

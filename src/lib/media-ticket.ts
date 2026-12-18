import { requestJson, type HttpOutcome } from "./http/http";
import { isRecord } from "./http/api-validation";

export interface MediaTicket {
  url: string;
}

export function mediaTicketPath(mediaUrl: string): string {
  const queryIndex = mediaUrl.indexOf("?");
  const pathname = queryIndex >= 0 ? mediaUrl.slice(0, queryIndex) : mediaUrl;
  const query = queryIndex >= 0 ? mediaUrl.slice(queryIndex) : "";
  const base = pathname.endsWith("/ticket")
    ? pathname
    : `${pathname.replace(/\/+$/, "")}/ticket`;
  return `${base}${query}`;
}

export function isSafeMediaUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:") return true;
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

export function fetchMediaTicket(
  mediaUrl: string,
  signal?: AbortSignal
): Promise<HttpOutcome<MediaTicket>> {
  return requestJson<MediaTicket>(mediaTicketPath(mediaUrl), {
    signal,
    validate: (data) =>
      isRecord(data) &&
      typeof data.url === "string" &&
      isSafeMediaUrl(data.url),
  });
}

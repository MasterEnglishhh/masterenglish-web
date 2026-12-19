import { requestJson, type PageResponse } from "@/lib/http/http";
import { toApiResult, type ApiResult } from "@/lib/http/result";
import { mistakePageSchema, type MistakeItem } from "./mistakes.model";

export type { MistakeItem };
export { mistakeRetryInput } from "./mistakes.model";

export async function fetchMistakes(
  query: {
    category?: string;
    status?: string;
    page?: number;
    size?: number;
  } = {},
  signal?: AbortSignal
): Promise<ApiResult<PageResponse<MistakeItem>>> {
  const params = new URLSearchParams({
    page: String(query.page ?? 0),
    size: String(query.size ?? 12),
  });
  if (query.category) params.set("category", query.category);
  if (query.status) params.set("status", query.status);

  const outcome = await requestJson<PageResponse<MistakeItem>>(
    `/api/v1/learning/mistakes?${params}`,
    {
      signal,
      validate: (v) => mistakePageSchema.safeParse(v).success,
    }
  );
  return toApiResult(outcome);
}

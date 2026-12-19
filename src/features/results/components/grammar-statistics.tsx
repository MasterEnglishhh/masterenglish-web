import { useCallback } from "react";
import Link from "next/link";
import { useApiResource } from "@/hooks/use-api-resource";
import { ErrorState } from "@/components/shared/feedback/error-state";
import { Card } from "@/components/ui/card";
import { fetchTopicStatistics } from "@/features/practice";
import { fetchGrammarTopicsProgress } from "../results.api";

export function GrammarStatistics({
  from,
  to,
}: {
  from?: string;
  to?: string;
}) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [statsRes, topicsRes] = await Promise.all([
        fetchTopicStatistics(signal, from && to ? { from, to } : undefined),
        fetchGrammarTopicsProgress(signal),
      ]);
      if (!statsRes.ok) return statsRes;
      const topicNames: Record<string, string> = {};
      if (topicsRes.ok) {
        for (const t of topicsRes.data) topicNames[t.topicId] = t.name;
      }
      return {
        ...statsRes,
        data: { stats: statsRes.data, topicNames },
      };
    },
    [from, to]
  );
  const { data, error, reload } = useApiResource(load);
  return (
    <Card
      variant="glass"
      padding="none"
      className="min-w-0 p-5 break-words sm:p-6"
    >
      <h2 className="text-ink mt-0 font-black">
        Thống kê ngữ pháp theo chủ điểm
      </h2>
      <p className="text-text-muted leading-relaxed">
        Tổng hợp các câu đã nộp, bao gồm bài luyện kết hợp nhiều chủ điểm.
      </p>
      {error && (
        <ErrorState variant="inline" message={error} onRetry={reload} />
      )}
      {data ? (
        data.stats.length ? (
          <ul className="m-0 grid list-none gap-3 p-0">
            {data.stats.map((item) => (
              <li
                key={item.topicId}
                className="border-border-subtle border-b py-2.5"
              >
                <Link
                  href={`/learn/grammar?topic=${item.topicId}`}
                  className="block min-h-11"
                >
                  <strong className="text-ink block">
                    {data.topicNames[item.topicId] ??
                      `Chủ điểm · ${item.topicId.slice(0, 8)}`}
                  </strong>
                  <span className="text-text-muted mt-1 block">
                    {item.attemptCount} lượt · {item.correctCount}/
                    {item.questionCount} câu đúng ·{" "}
                    {item.accuracyPercent === null
                      ? "Chưa có dữ liệu"
                      : `${item.accuracyPercent}%`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text-muted">
            Chưa có thống kê từ bài luyện đã nộp.
          </p>
        )
      ) : (
        !error && <p role="status">Đang tải thống kê...</p>
      )}
    </Card>
  );
}

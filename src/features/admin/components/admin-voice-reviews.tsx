"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Mascot } from "@/components/mascot";
import { Pagination } from "@/components/pagination";
import { useAuthSession } from "@/features/auth";
import type { PageResponse } from "@/lib/http";
import {
  fetchAdminVoiceReviews,
  type AdminVoiceStatus,
  type AdminVoiceSubmissionView,
} from "../lib/admin-voice-client";
import { VoiceReviewCard } from "./voice-review-card";

const STATUS_TABS: { value: AdminVoiceStatus | "ALL"; label: string }[] = [
  { value: "PENDING", label: "Chờ chấm" },
  { value: "PASS", label: "Đạt" },
  { value: "NEEDS_PRACTICE", label: "Cần luyện lại" },
  { value: "ALL", label: "Tất cả" },
];

export function AdminVoiceReviews() {
  const { user, isLoading: authLoading } = useAuthSession();
  const isContentAdmin = Boolean(user?.roles.includes("CONTENT_ADMIN"));

  const [status, setStatus] = useState<AdminVoiceStatus | "ALL">("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] =
    useState<PageResponse<AdminVoiceSubmissionView> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (authLoading || !isContentAdmin) return;
    const controller = new AbortController();
    void fetchAdminVoiceReviews(
      { status, q: query, page, size: 15 },
      controller.signal
    ).then((res) => {
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!res.success) {
        setError(res.error.message);
        return;
      }
      setError(null);
      setData(res.data);
    });
    return () => controller.abort();
  }, [authLoading, isContentAdmin, status, query, page, reloadTick]);

  if (authLoading) {
    return (
      <p className="admin-card-note" role="status">
        Đang kiểm tra quyền Content Admin...
      </p>
    );
  }

  if (!isContentAdmin) {
    return (
      <div className="glass-card admin-denied-card">
        <Mascot
          expression="thinking"
          idSuffix="-denied-voice-review"
          className="admin-denied-mascot"
        />
        <span className="admin-kicker">403 / TRUY CẬP GIỚI HẠN</span>
        <h2 className="admin-title">
          Quyền hạn <em>CONTENT_ADMIN</em>
        </h2>
        <p className="admin-description">
          Chức năng chấm phát âm từ vựng chỉ dành cho tài khoản Quản trị nội
          dung / Giảng viên (CONTENT_ADMIN).
        </p>
        <div className="admin-denied-actions">
          <Link href="/admin" className="btn-ghost">
            ← Về Tổng quan quản trị
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page-stack">
      <header className="admin-page-header glass-card">
        <div>
          <span className="admin-kicker">CONTENT OPS / VOICE REVIEWS</span>
          <h1 className="admin-title">
            Chấm <em>phát âm từ vựng</em>
          </h1>
          <p className="admin-description">
            Nghe bản thu của học viên, đối chiếu phát âm chuẩn và phản hồi
            nhanh Đạt hoặc Cần luyện lại.
          </p>
        </div>
      </header>

      <section className="glass-card admin-section-card">
        <div className="admin-voice-toolbar">
          <div
            className="admin-voice-tabs"
            role="tablist"
            aria-label="Lọc trạng thái"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={status === tab.value}
                className={
                  status === tab.value ? "btn-primary btn-sm" : "btn-ghost btn-sm"
                }
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  setStatus(tab.value);
                  setPage(0);
                  setReloadTick((v) => v + 1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            className="admin-voice-search"
            onSubmit={(event) => {
              event.preventDefault();
              setLoading(true);
              setError(null);
              setQuery(searchInput.trim());
              setPage(0);
              setReloadTick((v) => v + 1);
            }}
          >
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo từ hoặc email học viên..."
              aria-label="Tìm theo từ hoặc email học viên"
            />
            <button type="submit" className="btn-ghost btn-sm">
              <Search size={15} aria-hidden="true" />
              Tìm
            </button>
          </form>
        </div>

        {loading && (
          <p className="admin-card-note" role="status">
            Đang tải danh sách bài thu...
          </p>
        )}

        {error && (
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              setError(null);
              setReloadTick((v) => v + 1);
            }}
            idSuffix="-admin-voices-error"
          />
        )}

        {!loading && !error && data && data.items.length === 0 && (
          <EmptyState
            title="Không có bài thu nào"
            idSuffix="-admin-voices-empty"
          >
            Hiện không có bài thu phát âm phù hợp với bộ lọc đã chọn.
          </EmptyState>
        )}

        {!loading && !error && data && data.items.length > 0 && (
          <>
            <div className="admin-voice-list">
              {data.items.map((item) => (
                <VoiceReviewCard
                  key={`${item.id}:${item.updatedAt}`}
                  item={item}
                  onGraded={(updated) => {
                    if (status !== "ALL" && updated.status !== status) {
                      setLoading(true);
                      setPage(0);
                      setReloadTick((v) => v + 1);
                      return;
                    }
                    setData((prev) => {
                      if (!prev) return prev;
                      return {
                        ...prev,
                        items: prev.items.map((x) =>
                          x.id === updated.id ? updated : x
                        ),
                      };
                    });
                  }}
                />
              ))}
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              onChange={(nextPage) => {
                setLoading(true);
                setError(null);
                setPage(nextPage);
              }}
            />
          </>
        )}
      </section>
    </div>
  );
}
